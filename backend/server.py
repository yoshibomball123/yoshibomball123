from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import asyncio
import shutil
import logging
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import List, Optional

from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form, Request, Query, BackgroundTasks
from fastapi.staticfiles import StaticFiles
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field


# ---------- Config ----------
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGO = "HS256"
JWT_EXPIRE_DAYS = 7

UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Atelier API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ---------- Utility ----------
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), h.encode())
    except Exception:
        return False


def create_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRE_DAYS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)


async def get_current_user(creds: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> dict:
    if not creds:
        raise HTTPException(401, "Not authenticated")
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGO])
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user


async def get_current_user_optional(creds: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> Optional[dict]:
    if not creds:
        return None
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGO])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        return user
    except Exception:
        return None


def require_dev(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "dev":
        raise HTTPException(403, "Dev access required")
    return user


# ---------- Models ----------
class RegisterIn(BaseModel):
    email: str
    username: str
    password: str
    display_name: Optional[str] = None


class LoginIn(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    username: str
    display_name: str
    role: str
    bio: str = ""
    avatar_url: str = ""
    created_at: str


class MediaCreate(BaseModel):
    title: str
    description: str = ""
    tags: List[str] = []
    tags_artist: List[str] = []
    tags_studio: List[str] = []
    tags_copyright: List[str] = []
    tags_general: List[str] = []
    featured_usernames: List[str] = []
    media_type: str
    media_url: str
    thumbnail_url: str = ""
    pages: List[str] = []
    upload_as_username: Optional[str] = None  # legacy/dev override


class MediaUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    tags_artist: Optional[List[str]] = None
    tags_studio: Optional[List[str]] = None
    tags_copyright: Optional[List[str]] = None
    tags_general: Optional[List[str]] = None
    featured_usernames: Optional[List[str]] = None
    owner_username: Optional[str] = None


class FolderCreate(BaseModel):
    name: str
    cover_url: Optional[str] = ""


class FolderUpdate(BaseModel):
    name: Optional[str] = None
    cover_url: Optional[str] = None
    item_order: Optional[List[str]] = None


class FolderItemIn(BaseModel):
    media_id: str


class CommentCreate(BaseModel):
    media_id: str
    content: str


# ---------- Auth Routes ----------
@api_router.post("/auth/register")
async def register(data: RegisterIn):
    email = data.email.lower()
    username = data.username.strip().lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already registered")
    if await db.users.find_one({"username": username}):
        raise HTTPException(400, "Username taken")
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "email": email,
        "username": username,
        "password_hash": hash_password(data.password),
        "display_name": data.display_name or username,
        "role": "user",
        "bio": "",
        "avatar_url": "",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(doc)
    token = create_token(user_id)
    doc.pop("password_hash", None)
    doc.pop("_id", None)
    return {"token": token, "user": doc}


@api_router.post("/auth/login")
async def login(data: LoginIn):
    identifier = data.email.lower().strip().lstrip("@")
    # Accept either email or username
    user = await db.users.find_one({"$or": [{"email": identifier}, {"username": identifier}]})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(401, "Invalid credentials")
    token = create_token(user["id"])
    user.pop("password_hash", None)
    user.pop("_id", None)
    return {"token": token, "user": user}


@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


# ---------- Users ----------
@api_router.get("/users/{username}")
async def user_profile(username: str, viewer: Optional[dict] = Depends(get_current_user_optional)):
    u = await db.users.find_one({"username": username.lower()}, {"_id": 0, "password_hash": 0})
    if not u:
        raise HTTPException(404, "User not found")
    media_count = await db.media.count_documents({"owner_id": u["id"], "status": "published"})
    followers = await db.follows.count_documents({"following_id": u["id"]})
    following = await db.follows.count_documents({"follower_id": u["id"]})
    is_following = False
    if viewer:
        is_following = bool(await db.follows.find_one({"follower_id": viewer["id"], "following_id": u["id"]}))
    return {**u, "media_count": media_count, "followers": followers, "following": following, "is_following": is_following}


@api_router.patch("/users/me")
async def update_me(data: dict, user: dict = Depends(get_current_user)):
    allowed = {k: v for k, v in data.items() if k in ("display_name", "bio", "avatar_url", "banner_url", "profile_extra")}
    if allowed:
        await db.users.update_one({"id": user["id"]}, {"$set": allowed})
    u = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0})
    return u


@api_router.patch("/admin/users/{user_id}/profile")
async def admin_edit_profile(user_id: str, data: dict, user: dict = Depends(require_dev)):
    """Dev can edit anyone's profile fully — structured creator-page editor."""
    allowed = {k: v for k, v in data.items() if k in ("display_name", "bio", "avatar_url", "banner_url", "profile_extra", "role")}
    if allowed:
        await db.users.update_one({"id": user_id}, {"$set": allowed})
    u = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    return u


@api_router.post("/users/{user_id}/follow")
async def follow_user(user_id: str, user: dict = Depends(get_current_user)):
    if user_id == user["id"]:
        raise HTTPException(400, "Cannot follow yourself")
    existing = await db.follows.find_one({"follower_id": user["id"], "following_id": user_id})
    if existing:
        await db.follows.delete_one({"follower_id": user["id"], "following_id": user_id})
        return {"following": False}
    await db.follows.insert_one({
        "id": str(uuid.uuid4()),
        "follower_id": user["id"],
        "following_id": user_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"following": True}


# ---------- Upload (file) ----------
@api_router.post("/uploads/file")
async def upload_file(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    ext = Path(file.filename).suffix.lower() or ""
    fname = f"{uuid.uuid4().hex}{ext}"
    fpath = UPLOAD_DIR / fname
    with fpath.open("wb") as f:
        shutil.copyfileobj(file.file, f)
    url = f"/api/files/{fname}"
    return {"url": url, "filename": fname}


# ---------- Media ----------
async def _finalize_review(media_id: str):
    """Simulate review: after a few seconds, set status to published."""
    await asyncio.sleep(4)
    await db.media.update_one({"id": media_id}, {"$set": {"status": "published"}})


def _norm_tags(lst):
    return [t.strip().lower().replace(" ", "_") for t in (lst or []) if t and str(t).strip()]


async def _resolve_users(usernames):
    """Resolve a list of @handles into a mixed list:
    - existing accounts → {type: "account", id, username, display_name, avatar_url}
    - unknown names → {type: "text", name, id: None} (text-only credit, no profile link)
    """
    if not usernames:
        return []
    out = []
    for raw in usernames:
        if not raw or not str(raw).strip():
            continue
        clean = str(raw).strip().lstrip("@")
        u = await db.users.find_one(
            {"username": clean.lower()},
            {"_id": 0, "id": 1, "username": 1, "display_name": 1, "avatar_url": 1},
        )
        if u:
            out.append({"type": "account", **u})
        else:
            out.append({"type": "text", "name": clean, "id": None})
    return out


@api_router.post("/media")
async def create_media(data: MediaCreate, background: BackgroundTasks, user: dict = Depends(get_current_user)):
    media_id = str(uuid.uuid4())
    t_artist = _norm_tags(data.tags_artist)
    t_copy = _norm_tags(data.tags_copyright)
    t_gen = _norm_tags(data.tags_general) or _norm_tags(data.tags)
    all_tags = list(dict.fromkeys(t_artist + t_copy + t_gen))
    if data.media_type == "comic" and "comic" not in all_tags:
        t_gen = list(dict.fromkeys(t_gen + ["comic"]))
        all_tags.append("comic")
    featured = await _resolve_users(data.featured_usernames)
    pages = data.pages if data.media_type == "comic" else []

    owner_id = user["id"]
    owner_username = user["username"]
    if user.get("role") == "dev":
        first_account = next((f for f in featured if f.get("type") == "account"), None)
        if first_account:
            owner_id = first_account["id"]
            owner_username = first_account["username"]
        elif data.upload_as_username:
            target = await db.users.find_one(
                {"username": data.upload_as_username.lower().strip().lstrip("@")},
                {"_id": 0, "id": 1, "username": 1}
            )
            if target:
                owner_id = target["id"]
                owner_username = target["username"]

    doc = {
        "id": media_id,
        "owner_id": owner_id,
        "owner_username": owner_username,
        "title": data.title,
        "description": data.description,
        "tags": all_tags,
        "tags_artist": t_artist,
        "tags_copyright": t_copy,
        "tags_general": t_gen,
        "featured_users": featured,
        "media_type": data.media_type,
        "media_url": data.media_url,
        "thumbnail_url": data.thumbnail_url or data.media_url,
        "pages": pages,
        "page_count": len(pages),
        "status": "pending",
        "views": 0,
        "likes": 0,
        "rating_sum": 0,
        "rating_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.media.insert_one(doc)
    for t in all_tags:
        await db.tags.update_one({"name": t}, {"$inc": {"count": 1}, "$setOnInsert": {"name": t}}, upsert=True)
    background.add_task(_finalize_review, media_id)
    doc.pop("_id", None)
    return doc


def _parse_query(q: str):
    """Returns (include_tags, exclude_tags, text)."""
    include, exclude, text = [], [], []
    for tok in (q or "").split():
        if tok.startswith("-") and len(tok) > 1:
            exclude.append(tok[1:].lower())
        elif tok.startswith("+") and len(tok) > 1:
            include.append(tok[1:].lower())
        else:
            include.append(tok.lower())
            text.append(tok.lower())
    return include, exclude, text


@api_router.get("/media")
async def list_media(
    q: str = "",
    sort: str = "recent",  # recent | popular | top | oldest | views
    page: int = 1,
    page_size: int = 24,
    owner: Optional[str] = None,
    featured: Optional[str] = None,  # user id appearing in featured_users
    media_type: Optional[str] = None,  # image | video | comic
    status: str = "published",
):
    include, exclude, text = _parse_query(q)
    filt = {"status": status}
    if owner:
        filt["owner_id"] = owner
    if featured:
        filt["featured_users.id"] = featured
    if media_type:
        filt["media_type"] = media_type
    if include:
        filt["tags"] = {"$all": include}
    if exclude:
        filt.setdefault("tags", {})
        if isinstance(filt["tags"], dict):
            filt["tags"]["$nin"] = exclude
        else:
            filt["tags"] = {"$all": filt["tags"], "$nin": exclude}

    sort_spec = [("created_at", -1)]
    if sort == "popular" or sort == "views":
        sort_spec = [("views", -1), ("created_at", -1)]
    elif sort == "top":
        sort_spec = [("likes", -1), ("created_at", -1)]
    elif sort == "oldest":
        sort_spec = [("created_at", 1)]

    skip = max(0, (page - 1) * page_size)
    total = await db.media.count_documents(filt)
    cur = db.media.find(filt, {"_id": 0}).sort(sort_spec).skip(skip).limit(page_size)
    items = await cur.to_list(page_size)
    return {"items": items, "total": total, "page": page, "page_size": page_size, "pages": max(1, (total + page_size - 1) // page_size)}


@api_router.get("/media/{media_id}")
async def get_media(media_id: str):
    m = await db.media.find_one({"id": media_id}, {"_id": 0})
    if not m:
        raise HTTPException(404, "Not found")
    await db.media.update_one({"id": media_id}, {"$inc": {"views": 1}})
    m["views"] = m.get("views", 0) + 1
    return m


@api_router.patch("/media/{media_id}")
async def update_media(media_id: str, data: MediaUpdate, user: dict = Depends(get_current_user)):
    m = await db.media.find_one({"id": media_id})
    if not m:
        raise HTTPException(404, "Not found")
    if m["owner_id"] != user["id"] and user.get("role") != "dev":
        raise HTTPException(403, "Forbidden")
    payload = data.model_dump(exclude_none=True)
    updates = {}
    for k in ("title", "description"):
        if k in payload:
            updates[k] = payload[k]
    cat_changed = False
    for cat in ("tags_artist", "tags_studio", "tags_copyright", "tags_general"):
        if cat in payload:
            updates[cat] = _norm_tags(payload[cat])
            cat_changed = True
    if cat_changed:
        combined = list(dict.fromkeys(
            updates.get("tags_artist", m.get("tags_artist", [])) +
            updates.get("tags_studio", m.get("tags_studio", [])) +
            updates.get("tags_copyright", m.get("tags_copyright", [])) +
            updates.get("tags_general", m.get("tags_general", []))
        ))
        updates["tags"] = combined
    if "featured_usernames" in payload:
        updates["featured_users"] = await _resolve_users(payload["featured_usernames"])
    if "owner_username" in payload and user.get("role") == "dev":
        target = await db.users.find_one(
            {"username": payload["owner_username"].lower().lstrip("@")},
            {"_id": 0, "id": 1, "username": 1}
        )
        if target:
            updates["owner_id"] = target["id"]
            updates["owner_username"] = target["username"]
    if updates:
        await db.media.update_one({"id": media_id}, {"$set": updates})
    out = await db.media.find_one({"id": media_id}, {"_id": 0})
    return out


@api_router.delete("/media/{media_id}")
async def delete_media(media_id: str, user: dict = Depends(get_current_user)):
    m = await db.media.find_one({"id": media_id})
    if not m:
        raise HTTPException(404, "Not found")
    if m["owner_id"] != user["id"] and user.get("role") != "dev":
        raise HTTPException(403, "Forbidden")
    await db.media.delete_one({"id": media_id})
    return {"ok": True}


@api_router.post("/media/{media_id}/like")
async def like_media(media_id: str, user: dict = Depends(get_current_user)):
    existing = await db.likes.find_one({"user_id": user["id"], "media_id": media_id})
    if existing:
        await db.likes.delete_one({"user_id": user["id"], "media_id": media_id})
        await db.media.update_one({"id": media_id}, {"$inc": {"likes": -1}})
        return {"liked": False}
    await db.likes.insert_one({"id": str(uuid.uuid4()), "user_id": user["id"], "media_id": media_id, "created_at": datetime.now(timezone.utc).isoformat()})
    await db.media.update_one({"id": media_id}, {"$inc": {"likes": 1}})
    return {"liked": True}


@api_router.post("/media/{media_id}/rate")
async def rate_media(media_id: str, payload: dict, user: dict = Depends(get_current_user)):
    rating = int(payload.get("rating", 0))
    if rating < 1 or rating > 5:
        raise HTTPException(400, "Rating must be 1-5")
    existing = await db.ratings.find_one({"user_id": user["id"], "media_id": media_id})
    if existing:
        diff = rating - existing["rating"]
        await db.ratings.update_one({"id": existing["id"]}, {"$set": {"rating": rating}})
        await db.media.update_one({"id": media_id}, {"$inc": {"rating_sum": diff}})
    else:
        await db.ratings.insert_one({"id": str(uuid.uuid4()), "user_id": user["id"], "media_id": media_id, "rating": rating, "created_at": datetime.now(timezone.utc).isoformat()})
        await db.media.update_one({"id": media_id}, {"$inc": {"rating_sum": rating, "rating_count": 1}})
    m = await db.media.find_one({"id": media_id}, {"_id": 0})
    return m


# ---------- Folders ----------
@api_router.get("/folders")
async def list_folders(owner: Optional[str] = None, user: Optional[dict] = Depends(get_current_user_optional)):
    target = owner or (user["id"] if user else None)
    if not target:
        raise HTTPException(400, "Provide owner or login")
    cur = db.folders.find({"owner_id": target}, {"_id": 0}).sort("created_at", -1)
    folders = await cur.to_list(500)
    return folders


@api_router.post("/folders")
async def create_folder(data: FolderCreate, user: dict = Depends(get_current_user)):
    fid = str(uuid.uuid4())
    doc = {
        "id": fid,
        "owner_id": user["id"],
        "name": data.name,
        "cover_url": data.cover_url or "",
        "item_ids": [],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.folders.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.get("/folders/{folder_id}")
async def get_folder(folder_id: str):
    f = await db.folders.find_one({"id": folder_id}, {"_id": 0})
    if not f:
        raise HTTPException(404, "Not found")
    if f.get("item_ids"):
        items = await db.media.find({"id": {"$in": f["item_ids"]}}, {"_id": 0}).to_list(500)
        # preserve order
        idx = {m["id"]: m for m in items}
        f["items"] = [idx[i] for i in f["item_ids"] if i in idx]
    else:
        f["items"] = []
    return f


@api_router.patch("/folders/{folder_id}")
async def update_folder(folder_id: str, data: FolderUpdate, user: dict = Depends(get_current_user)):
    f = await db.folders.find_one({"id": folder_id})
    if not f:
        raise HTTPException(404, "Not found")
    if f["owner_id"] != user["id"] and user.get("role") != "dev":
        raise HTTPException(403, "Forbidden")
    updates = {}
    if data.name is not None:
        updates["name"] = data.name
    if data.cover_url is not None:
        updates["cover_url"] = data.cover_url
    if data.item_order is not None:
        # filter to existing items only
        current = set(f.get("item_ids", []))
        updates["item_ids"] = [i for i in data.item_order if i in current]
    if updates:
        await db.folders.update_one({"id": folder_id}, {"$set": updates})
    out = await db.folders.find_one({"id": folder_id}, {"_id": 0})
    return out


@api_router.post("/folders/{folder_id}/items")
async def add_to_folder(folder_id: str, data: FolderItemIn, user: dict = Depends(get_current_user)):
    f = await db.folders.find_one({"id": folder_id})
    if not f or f["owner_id"] != user["id"]:
        raise HTTPException(404, "Not found")
    if data.media_id not in f.get("item_ids", []):
        await db.folders.update_one({"id": folder_id}, {"$push": {"item_ids": data.media_id}})
    out = await db.folders.find_one({"id": folder_id}, {"_id": 0})
    return out


@api_router.delete("/folders/{folder_id}/items/{media_id}")
async def remove_from_folder(folder_id: str, media_id: str, user: dict = Depends(get_current_user)):
    f = await db.folders.find_one({"id": folder_id})
    if not f or f["owner_id"] != user["id"]:
        raise HTTPException(404, "Not found")
    await db.folders.update_one({"id": folder_id}, {"$pull": {"item_ids": media_id}})
    return {"ok": True}


@api_router.delete("/folders/{folder_id}")
async def delete_folder(folder_id: str, user: dict = Depends(get_current_user)):
    f = await db.folders.find_one({"id": folder_id})
    if not f:
        raise HTTPException(404, "Not found")
    if f["owner_id"] != user["id"] and user.get("role") != "dev":
        raise HTTPException(403, "Forbidden")
    await db.folders.delete_one({"id": folder_id})
    return {"ok": True}


# ---------- Comments ----------
@api_router.get("/comments")
async def list_comments(media_id: str):
    cur = db.comments.find({"media_id": media_id}, {"_id": 0}).sort("created_at", -1)
    items = await cur.to_list(500)
    return items

# ---------- Studios ----------
@api_router.get("/studios")
async def list_studios(q: str = ""):
    filt = {}
    if q:
        filt = {"$or": [{"slug": {"$regex": f"^{q.lower()}"}}, {"name": {"$regex": q, "$options": "i"}}]}
    cur = db.studios.find(filt, {"_id": 0}).sort("name", 1)
    return await cur.to_list(200)


@api_router.get("/studios/{slug}")
async def get_studio(slug: str):
    s = await db.studios.find_one({"slug": slug.lower()}, {"_id": 0})
    if not s:
        # auto-create stub if the slug exists as a tag on media
        count = await db.media.count_documents({"tags_studio": slug.lower(), "status": "published"})
        if count == 0:
            raise HTTPException(404, "Not found")
        s = {"slug": slug.lower(), "name": slug.lower().replace("_", " ").title(), "description": "", "banner_url": "", "avatar_url": ""}
    s["media_count"] = await db.media.count_documents({"tags_studio": s["slug"], "status": "published"})
    return s


@api_router.post("/admin/studios")
async def upsert_studio(payload: dict, user: dict = Depends(require_dev)):
    slug = (payload or {}).get("slug", "").strip().lower().replace(" ", "_")
    if not slug:
        raise HTTPException(400, "Slug required")
    doc = {
        "slug": slug,
        "name": (payload or {}).get("name", slug.replace("_", " ").title()),
        "description": (payload or {}).get("description", ""),
        "banner_url": (payload or {}).get("banner_url", ""),
        "avatar_url": (payload or {}).get("avatar_url", ""),
    }
    await db.studios.update_one({"slug": slug}, {"$set": doc}, upsert=True)
    out = await db.studios.find_one({"slug": slug}, {"_id": 0})
    return out


# ---------- Creator applications ----------
@api_router.post("/applications")
async def submit_application(payload: dict, user: dict = Depends(get_current_user)):
    if user.get("role") in ("creator", "dev"):
        raise HTTPException(400, "Already a creator")
    existing = await db.creator_applications.find_one({"user_id": user["id"], "status": "pending"})
    if existing:
        raise HTTPException(400, "Application already pending")
    reason = (payload or {}).get("reason", "")
    portfolio_url = (payload or {}).get("portfolio_url", "")
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "username": user["username"],
        "display_name": user.get("display_name", user["username"]),
        "reason": reason,
        "portfolio_url": portfolio_url,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "reviewed_at": None,
    }
    await db.creator_applications.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.get("/applications/me")
async def my_application(user: dict = Depends(get_current_user)):
    a = await db.creator_applications.find_one(
        {"user_id": user["id"]}, {"_id": 0}, sort=[("created_at", -1)]
    )
    return a or {"status": "none"}


@api_router.get("/admin/applications")
async def admin_apps(user: dict = Depends(require_dev)):
    cur = db.creator_applications.find({}, {"_id": 0}).sort("created_at", -1)
    return await cur.to_list(500)


@api_router.post("/admin/applications/{app_id}/approve")
async def approve_app(app_id: str, user: dict = Depends(require_dev)):
    a = await db.creator_applications.find_one({"id": app_id})
    if not a:
        raise HTTPException(404, "Not found")
    await db.users.update_one({"id": a["user_id"]}, {"$set": {"role": "creator"}})
    await db.creator_applications.update_one(
        {"id": app_id},
        {"$set": {"status": "approved", "reviewed_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"ok": True}


@api_router.post("/admin/applications/{app_id}/deny")
async def deny_app(app_id: str, user: dict = Depends(require_dev)):
    a = await db.creator_applications.find_one({"id": app_id})
    if not a:
        raise HTTPException(404, "Not found")
    await db.creator_applications.update_one(
        {"id": app_id},
        {"$set": {"status": "denied", "reviewed_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"ok": True}


# Quick promote/demote by username (dev one-click)
@api_router.post("/admin/promote")
async def promote_by_username(payload: dict, user: dict = Depends(require_dev)):
    target_username = (payload or {}).get("username", "").lower().lstrip("@")
    new_role = (payload or {}).get("role", "creator")
    if new_role not in ("user", "creator", "dev"):
        raise HTTPException(400, "Invalid role")
    if not target_username:
        raise HTTPException(400, "Username required")
    result = await db.users.update_one({"username": target_username}, {"$set": {"role": new_role}})
    if result.matched_count == 0:
        raise HTTPException(404, "User not found")
    u = await db.users.find_one({"username": target_username}, {"_id": 0, "password_hash": 0})
    return u


@api_router.get("/me/liked")
async def my_liked(user: dict = Depends(get_current_user), page: int = 1, page_size: int = 24):
    skip = max(0, (page - 1) * page_size)
    likes = await db.likes.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).skip(skip).limit(page_size).to_list(page_size)
    ids = [l["media_id"] for l in likes]
    items = []
    if ids:
        cur = db.media.find({"id": {"$in": ids}, "status": "published"}, {"_id": 0})
        media_by_id = {m["id"]: m async for m in cur}
        items = [media_by_id[i] for i in ids if i in media_by_id]
    return {"items": items, "page": page, "total": await db.likes.count_documents({"user_id": user["id"]})}




@api_router.post("/comments")
async def create_comment(data: CommentCreate, user: dict = Depends(get_current_user)):
    doc = {
        "id": str(uuid.uuid4()),
        "media_id": data.media_id,
        "user_id": user["id"],
        "username": user["username"],
        "display_name": user.get("display_name", user["username"]),
        "avatar_url": user.get("avatar_url", ""),
        "content": data.content,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.comments.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.delete("/comments/{comment_id}")
async def delete_comment(comment_id: str, user: dict = Depends(get_current_user)):
    c = await db.comments.find_one({"id": comment_id})
    if not c:
        raise HTTPException(404, "Not found")
    if c["user_id"] != user["id"] and user.get("role") != "dev":
        raise HTTPException(403, "Forbidden")
    await db.comments.delete_one({"id": comment_id})
    return {"ok": True}


# ---------- Stories ----------
@api_router.post("/stories")
async def create_story(payload: dict, user: dict = Depends(get_current_user)):
    media_url = (payload or {}).get("media_url")
    if not media_url:
        raise HTTPException(400, "media_url required")
    now = datetime.now(timezone.utc)
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "username": user["username"],
        "display_name": user.get("display_name", user["username"]),
        "avatar_url": user.get("avatar_url", ""),
        "media_url": media_url,
        "media_type": (payload or {}).get("media_type", "image"),
        "created_at": now.isoformat(),
        "expires_at": (now + timedelta(hours=24)).isoformat(),
    }
    await db.stories.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.get("/stories")
async def list_stories():
    now_iso = datetime.now(timezone.utc).isoformat()
    cur = db.stories.find({"expires_at": {"$gt": now_iso}}, {"_id": 0}).sort("created_at", -1)
    items = await cur.to_list(500)
    by_user = {}
    for s in items:
        by_user.setdefault(s["user_id"], {
            "user_id": s["user_id"], "username": s["username"],
            "display_name": s["display_name"], "avatar_url": s["avatar_url"], "stories": []
        })
        by_user[s["user_id"]]["stories"].append(s)
    return list(by_user.values())


@api_router.delete("/stories/{story_id}")
async def delete_story(story_id: str, user: dict = Depends(get_current_user)):
    s = await db.stories.find_one({"id": story_id})
    if not s:
        raise HTTPException(404, "Not found")
    if s["user_id"] != user["id"] and user.get("role") != "dev":
        raise HTTPException(403, "Forbidden")
    await db.stories.delete_one({"id": story_id})
    return {"ok": True}


# ---------- User autocomplete ----------
@api_router.get("/users/search/autocomplete")
async def autocomplete_users(q: str = "", limit: int = 10):
    if not q:
        return []
    needle = q.strip().lower().lstrip("@")
    if not needle:
        return []
    cur = db.users.find(
        {"$or": [
            {"username": {"$regex": needle}},
            {"display_name": {"$regex": needle, "$options": "i"}},
        ]},
        {"_id": 0, "id": 1, "username": 1, "display_name": 1, "avatar_url": 1, "role": 1}
    ).limit(limit)
    return await cur.to_list(limit)



# ---------- Creators ----------
@api_router.get("/creators")
async def list_creators(q: str = "", sort: str = "popular", page: int = 1, page_size: int = 24):
    """Browse creators. Only users with role='creator' show up here."""
    filt = {"role": "creator"}
    if q:
        filt = {"$and": [
            {"role": "creator"},
            {"$or": [
                {"username": {"$regex": f"^{q.lower()}"}},
                {"display_name": {"$regex": q, "$options": "i"}},
            ]}
        ]}
    skip = max(0, (page - 1) * page_size)
    total = await db.users.count_documents(filt)
    cur = db.users.find(filt, {"_id": 0, "password_hash": 0}).skip(skip).limit(page_size)
    users = await cur.to_list(page_size)
    for u in users:
        u["followers"] = await db.follows.count_documents({"following_id": u["id"]})
        u["media_count"] = await db.media.count_documents({"owner_id": u["id"], "status": "published"})
        samples = await db.media.find({"owner_id": u["id"], "status": "published"}, {"_id": 0, "id": 1, "thumbnail_url": 1, "media_url": 1, "media_type": 1}).sort("created_at", -1).limit(3).to_list(3)
        u["samples"] = samples
    if sort == "popular":
        users.sort(key=lambda x: x["followers"], reverse=True)
    elif sort == "active":
        users.sort(key=lambda x: x["media_count"], reverse=True)
    else:
        users.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return {"items": users, "total": total, "page": page, "pages": max(1, (total + page_size - 1) // page_size)}


# ---------- Tags ----------
@api_router.get("/tags")
async def list_tags(q: str = "", limit: int = 50):
    """Compute tag counts live from published media — always accurate, no stale entries."""
    match_stage = {"status": "published"}
    pipeline = [
        {"$match": match_stage},
        {"$unwind": "$tags"},
        {"$group": {"_id": "$tags", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": int(limit)},
        {"$project": {"_id": 0, "name": "$_id", "count": 1}},
    ]
    if q:
        pipeline.insert(3, {"$match": {"_id": {"$regex": f"^{q.lower()}"}}})
    cur = db.media.aggregate(pipeline)
    return await cur.to_list(int(limit))


# ---------- Feed (recommendation) ----------
@api_router.get("/feed")
async def feed(user: Optional[dict] = Depends(get_current_user_optional), page: int = 1, page_size: int = 24):
    """Personalized feed: weighted by user's liked tags + recency, otherwise just recent + popular blend."""
    tag_weights = {}
    if user:
        # Aggregate tags from user's liked media
        liked = await db.likes.find({"user_id": user["id"]}, {"_id": 0}).limit(100).to_list(100)
        media_ids = [l["media_id"] for l in liked]
        if media_ids:
            cur = db.media.find({"id": {"$in": media_ids}}, {"_id": 0, "tags": 1})
            async for m in cur:
                for t in m.get("tags", []):
                    tag_weights[t] = tag_weights.get(t, 0) + 1

    skip = max(0, (page - 1) * page_size)
    # Get recent + popular pool
    pool = await db.media.find({"status": "published"}, {"_id": 0}).sort("created_at", -1).limit(200).to_list(200)
    # Score
    for m in pool:
        score = m.get("views", 0) * 0.1 + m.get("likes", 0) * 1.0
        for t in m.get("tags", []):
            score += tag_weights.get(t, 0) * 5
        m["_score"] = score
    pool.sort(key=lambda x: x["_score"], reverse=True)
    items = pool[skip:skip + page_size]
    for m in items:
        m.pop("_score", None)
    return {"items": items, "page": page, "page_size": page_size, "total": len(pool)}


# ---------- Admin (dev) ----------
@api_router.get("/admin/stats")
async def admin_stats(user: dict = Depends(require_dev)):
    return {
        "users": await db.users.count_documents({}),
        "media": await db.media.count_documents({}),
        "pending_media": await db.media.count_documents({"status": "pending"}),
        "folders": await db.folders.count_documents({}),
        "comments": await db.comments.count_documents({}),
        "tags": await db.tags.count_documents({}),
    }


@api_router.get("/admin/users")
async def admin_users(user: dict = Depends(require_dev)):
    cur = db.users.find({}, {"_id": 0, "password_hash": 0}).sort("created_at", -1)
    return await cur.to_list(500)


@api_router.post("/admin/users")
async def admin_create_user(payload: dict, user: dict = Depends(require_dev)):
    """Dev: create accounts directly without email verification."""
    username = (payload or {}).get("username", "").strip().lower().lstrip("@")
    display_name = (payload or {}).get("display_name", "").strip() or username
    role = (payload or {}).get("role", "creator")
    password = (payload or {}).get("password", "demo12345")
    email = (payload or {}).get("email", f"{username}@local.created").lower()
    if not username:
        raise HTTPException(400, "Username required")
    if role not in ("user", "creator", "dev"):
        raise HTTPException(400, "Invalid role")
    if await db.users.find_one({"username": username}):
        raise HTTPException(400, "Username taken")
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email taken")
    doc = {
        "id": str(uuid.uuid4()),
        "email": email,
        "username": username,
        "password_hash": hash_password(password),
        "display_name": display_name,
        "role": role,
        "bio": "",
        "avatar_url": "",
        "banner_url": "",
        "profile_extra": {},
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(doc)
    doc.pop("password_hash", None)
    doc.pop("_id", None)
    return doc


@api_router.delete("/admin/users/{user_id}")
async def admin_delete_user(user_id: str, user: dict = Depends(require_dev)):
    if user_id == user["id"]:
        raise HTTPException(400, "Cannot delete yourself")
    target = await db.users.find_one({"id": user_id})
    if not target:
        raise HTTPException(404, "Not found")
    await db.users.delete_one({"id": user_id})
    return {"ok": True}


@api_router.patch("/admin/users/{user_id}")
async def admin_update_user(user_id: str, data: dict, user: dict = Depends(require_dev)):
    allowed = {k: v for k, v in data.items() if k in ("role", "display_name", "bio", "avatar_url")}
    if allowed:
        await db.users.update_one({"id": user_id}, {"$set": allowed})
    u = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    return u


@api_router.post("/admin/media/{media_id}/approve")
async def admin_approve(media_id: str, user: dict = Depends(require_dev)):
    await db.media.update_one({"id": media_id}, {"$set": {"status": "published"}})
    return {"ok": True}


@api_router.get("/admin/pending")
async def admin_pending(user: dict = Depends(require_dev)):
    cur = db.media.find({"status": "pending"}, {"_id": 0}).sort("created_at", -1)
    return await cur.to_list(500)


# ---------- Health ----------
@api_router.get("/")
async def root():
    return {"status": "ok", "service": "atelier"}


# Mount router and static files
app.include_router(api_router)
app.mount("/api/files", StaticFiles(directory=str(UPLOAD_DIR)), name="files")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- Startup: seed admin + indexes ----------
@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("username", unique=True)
    await db.media.create_index("tags")
    await db.media.create_index("owner_id")
    await db.media.create_index("created_at")
    await db.follows.create_index([("follower_id", 1), ("following_id", 1)], unique=True)
    await db.likes.create_index([("user_id", 1), ("media_id", 1)], unique=True)
    await db.ratings.create_index([("user_id", 1), ("media_id", 1)], unique=True)
    # Auto-publish any media stuck in pending (in case the background task was interrupted)
    await db.media.update_many({"status": "pending"}, {"$set": {"status": "published"}})

    # Drop the stale standalone tags collection — counts are now computed live from media
    try:
        await db.tags.drop()
    except Exception:
        pass

    # seed dev account
    admin_email = os.environ.get("ADMIN_EMAIL", "dev@platform.local").lower()
    admin_pw = os.environ.get("ADMIN_PASSWORD", "dev12345")
    admin_username = os.environ.get("ADMIN_USERNAME", "dev").lower()
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "username": admin_username,
            "password_hash": hash_password(admin_pw),
            "display_name": "Dev",
            "role": "dev",
            "bio": "Platform creator. Curating the cinematic.",
            "avatar_url": "",
            "banner_url": "",
            "profile_extra": {},
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded dev account: %s", admin_email)
    else:
        updates = {}
        if existing.get("role") != "dev":
            updates["role"] = "dev"
        if not verify_password(admin_pw, existing["password_hash"]):
            updates["password_hash"] = hash_password(admin_pw)
        if updates:
            await db.users.update_one({"email": admin_email}, {"$set": updates})

    # Seed demo accounts for testing layouts
    demo_seeds = [
        {"email": "alice@test.local", "username": "alice", "password": "alice12345",
         "display_name": "Alice Demo", "role": "user",
         "bio": "Just here to browse and like things.",
         "avatar_url": "", "banner_url": ""},
        {"email": "star@test.local", "username": "starlight", "password": "star12345",
         "display_name": "Starlight",
         "role": "creator",
         "bio": "Cinematic still-life and original character work.",
         "avatar_url": "", "banner_url": "",
         "profile_extra": {
             "about": "Multimedia artist working in original character design and short-form animation.",
             "age_or_dob": "—",
             "gender": "—",
             "likes": "moody lighting, analog film",
             "interests": "storytelling, lighting design",
             "hobbies": "film photography",
             "birthplace": "—",
             "links": "",
         }},
    ]
    for s in demo_seeds:
        ex = await db.users.find_one({"email": s["email"]})
        if not ex:
            await db.users.insert_one({
                "id": str(uuid.uuid4()),
                "email": s["email"], "username": s["username"],
                "password_hash": hash_password(s["password"]),
                "display_name": s["display_name"], "role": s["role"],
                "bio": s["bio"], "avatar_url": s.get("avatar_url", ""),
                "banner_url": s.get("banner_url", ""),
                "profile_extra": s.get("profile_extra", {}),
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
            logger.info("Seeded demo account: %s", s["email"])
        else:
            # Ensure password is current
            if not verify_password(s["password"], ex["password_hash"]):
                await db.users.update_one({"email": s["email"]}, {"$set": {"password_hash": hash_password(s["password"])}})


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
