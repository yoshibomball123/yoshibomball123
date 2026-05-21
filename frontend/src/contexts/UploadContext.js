import { createContext, useContext, useState, useCallback, useRef } from "react";
import api from "@/api";

const UploadCtx = createContext(null);

let nextId = 1;

export function UploadProvider({ children }) {
  const [jobs, setJobs] = useState([]); // {id, label, phase, progress, statusText, mediaId, error}
  const jobsRef = useRef(jobs);
  jobsRef.current = jobs;

  const upsert = useCallback((id, patch) => {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  }, []);

  const startUpload = useCallback(async ({ files, mode, payloadBase, onComplete }) => {
    const id = nextId++;
    const label = mode === "comic"
      ? `Comic · ${files.length} pages`
      : mode === "batch"
      ? `Batch · ${files.length} files`
      : files[0]?.name || "Upload";

    setJobs((prev) => [...prev, { id, label, phase: "uploading", progress: 0, statusText: "Starting…" }]);

    const uploadOne = async (file, onProg) => {
      const fd = new FormData();
      fd.append("file", file);
      const r = await api.post("/uploads/file", fd, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: onProg,
      });
      return r.data.url;
    };

    const waitForPublished = async (mid) => {
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 700));
        try {
          const { data: m } = await api.get(`/media/${mid}`);
          if (m.status === "published") return m;
        } catch {}
      }
      return null;
    };

    try {
      let createdId = null;

      if (mode === "single") {
        upsert(id, { statusText: "Uploading file…" });
        const url = await uploadOne(files[0], (e) =>
          upsert(id, { progress: Math.round((e.loaded * 70) / (e.total || 1)) })
        );
        upsert(id, { statusText: "Awaiting review…", progress: 80 });
        const type = files[0].type.startsWith("video") ? "video" : "image";
        const { data: created } = await api.post("/media", { ...payloadBase, media_type: type, media_url: url, thumbnail_url: url });
        createdId = created.id;
        await waitForPublished(created.id);
      } else if (mode === "comic") {
        upsert(id, { statusText: `Uploading ${files.length} pages…` });
        const urls = [];
        for (let i = 0; i < files.length; i++) {
          const url = await uploadOne(files[i]);
          urls.push(url);
          upsert(id, { progress: Math.round(((i + 1) / files.length) * 70) });
        }
        upsert(id, { statusText: "Awaiting review…", progress: 80 });
        const { data: created } = await api.post("/media", { ...payloadBase, media_type: "comic", media_url: urls[0], thumbnail_url: urls[0], pages: urls });
        createdId = created.id;
        await waitForPublished(created.id);
      } else {
        // batch
        const createdList = [];
        for (let i = 0; i < files.length; i++) {
          upsert(id, { statusText: `Uploading ${i + 1} of ${files.length}…` });
          const url = await uploadOne(files[i]);
          const type = files[i].type.startsWith("video") ? "video" : "image";
          const baseTitle = payloadBase.title?.trim() || files[i].name.replace(/\.[^.]+$/, "");
          const itemTitle = files.length > 1 && payloadBase.title?.trim() ? `${baseTitle} · ${i + 1}` : baseTitle;
          const { data: m } = await api.post("/media", { ...payloadBase, title: itemTitle, media_type: type, media_url: url, thumbnail_url: url });
          createdList.push(m);
          upsert(id, { progress: Math.round(((i + 1) / files.length) * 85) });
        }
        upsert(id, { statusText: `Awaiting review for ${createdList.length}…`, progress: 95 });
        if (createdList[0]) await waitForPublished(createdList[0].id);
        createdId = createdList[0]?.id;
      }

      upsert(id, { phase: "done", progress: 100, mediaId: createdId, statusText: "Published" });
      if (onComplete) onComplete(createdId);
      // auto-dismiss after 6s
      setTimeout(() => setJobs((prev) => prev.filter((j) => j.id !== id)), 6000);
    } catch (e) {
      const d = e?.response?.data?.detail;
      upsert(id, { phase: "error", error: typeof d === "string" ? d : "Upload failed" });
    }
  }, [upsert]);

  const dismiss = useCallback((id) => setJobs((prev) => prev.filter((j) => j.id !== id)), []);

  return (
    <UploadCtx.Provider value={{ jobs, startUpload, dismiss }}>
      {children}
    </UploadCtx.Provider>
  );
}

export const useUploads = () => useContext(UploadCtx);
