import "@/App.css";
import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { UploadProvider } from "@/contexts/UploadContext";
import NavBar from "@/components/NavBar";
import UploadOverlay from "@/components/UploadOverlay";
import Home from "@/pages/Home";
import Search from "@/pages/Search";
import Creators from "@/pages/Creators";
import Auth from "@/pages/Auth";
import Upload from "@/pages/Upload";
import MediaDetail from "@/pages/MediaDetail";
import Profile from "@/pages/Profile";
import Folders from "@/pages/Folders";
import FolderDetail from "@/pages/FolderDetail";
import Admin from "@/pages/Admin";
import Apply from "@/pages/Apply";
import Account from "@/pages/Account";
import Liked from "@/pages/Liked";
import StudioPage from "@/pages/StudioPage";
import { Toaster } from "sonner";

function NotFound() {
  return (
    <div className="max-w-xl mx-auto py-20 text-center fade-up" data-testid="not-found">
      <p className="label">404</p>
      <h1 className="heading text-4xl mt-2">Not found.</h1>
      <a href="/" className="btn primary mt-6 inline-flex" data-testid="not-found-home">Return home</a>
    </div>
  );
}

export default function App() {
  useEffect(() => {
    const kill = () => {
      const els = document.querySelectorAll('#emergent-badge, a[href*="emergent.sh"]');
      els.forEach((el) => el.remove());
    };
    kill();
    const obs = new MutationObserver(kill);
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);

  return (
    <div className="App grain min-h-screen">
      <AuthProvider>
        <UploadProvider>
          <BrowserRouter>
            <NavBar />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/search" element={<Search />} />
              <Route path="/creators" element={<Creators />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/upload" element={<Upload />} />
              <Route path="/m/:id" element={<MediaDetail />} />
              <Route path="/u/:username" element={<Profile />} />
              <Route path="/folders" element={<Folders />} />
              <Route path="/folder/:id" element={<FolderDetail />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/apply" element={<Apply />} />
              <Route path="/account" element={<Account />} />
              <Route path="/liked" element={<Liked />} />
              <Route path="/studio/:slug" element={<StudioPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            <UploadOverlay />
            <Toaster theme="dark" position="bottom-right" />
          </BrowserRouter>
        </UploadProvider>
      </AuthProvider>
    </div>
  );
}
