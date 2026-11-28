import { useEffect, useRef, useState } from "react";
import api, { downloadFile, errorMessage } from "../api/client";
import { validatePdf, validateText } from "../utils/validation";
import { formatDate, formatFileSize } from "../utils/format";
import { EmptyState } from "./AppLayout";
import { DownloadIcon, FileIcon, UploadIcon } from "./Icons";

// Teacher ta class ekata PDF notes upload karanna, download karanna saha delete karanna
export default function ClassNotes({ classId }) {
  const [notes, setNotes] = useState([]);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [busyId, setBusyId] = useState(null);   // download ho delete wena note eka
  const fileInput = useRef(null);

  useEffect(() => {
    api.get(`/api/classes/${classId}/notes`)
      .then((res) => setNotes(res.data))
      .catch((err) => setError(errorMessage(err)));
  }, [classId]);

  async function handleUpload(e) {
    e.preventDefault();
    const invalid = validateText(title, "Title", { max: 100 }) || validatePdf(file);
    setUploadError(invalid);
    if (invalid) return;

    const form = new FormData();
    form.append("title", title.trim());
    form.append("file", file);

    setUploading(true);
    try {
      const { data } = await api.post(`/api/classes/${classId}/notes`, form);
      setNotes((prev) => [data, ...prev]);
      setTitle("");
      setFile(null);
      fileInput.current.value = "";
    } catch (err) {
      setUploadError(errorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload(n) {
    setError("");
    setBusyId(n.noteId);
    try {
      await downloadFile(`/api/classes/${classId}/notes/${n.noteId}/file`, n.fileName);
    } catch {
      setError(`Could not download "${n.title}". Please try again.`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(n) {
    if (!window.confirm(`Delete "${n.title}"? Students will no longer be able to download it.`)) return;
    setError("");
    setBusyId(n.noteId);
    try {
      await api.delete(`/api/classes/${classId}/notes/${n.noteId}`);
      setNotes((prev) => prev.filter((x) => x.noteId !== n.noteId));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="card overflow-hidden">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            Class notes
            <span className="badge badge-slate">{notes.length}</span>
          </h2>
          <p className="card-subtitle">PDF files every student in this class can download.</p>
        </div>
      </div>

      <div className="card-toolbar">
        <form onSubmit={handleUpload} noValidate className="flex flex-col gap-2 lg:flex-row">
          <label className="block flex-1">
            <span className="sr-only">Title</span>
            <input type="text" maxLength={100} placeholder="Title, e.g. Lesson 3 - Organic Chemistry" value={title}
              onChange={(e) => { setTitle(e.target.value); setUploadError(""); }} className="input mt-0" />
          </label>
          <label className="block flex-1">
            <span className="sr-only">PDF file (max 10 MB)</span>
            <input ref={fileInput} type="file" accept="application/pdf,.pdf"
              onChange={(e) => { setFile(e.target.files[0] ?? null); setUploadError(""); }}
              className="input mt-0 py-1.5 text-slate-600 file:mr-3 file:cursor-pointer file:rounded file:border-0 file:bg-slate-100 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200" />
          </label>
          <button type="submit" disabled={uploading} className="btn btn-primary">
            <UploadIcon />
            {uploading ? "Uploading..." : "Upload PDF"}
          </button>
        </form>
        {uploadError ? <p className="field-error">{uploadError}</p> : <p className="mt-1.5 text-xs text-slate-500">PDF only, up to 10 MB.</p>}
      </div>

      {error && <p className="alert-error mx-5 mt-4">{error}</p>}

      {notes.length === 0 ? (
        <EmptyState icon={<FileIcon className="h-5 w-5" />} title="No notes uploaded yet"
          hint="Upload a PDF above and every student in this class can download it." />
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th className="num">Size</th>
                <th>Uploaded</th>
                <th className="text-right"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {notes.map((n) => (
                <tr key={n.noteId}>
                  <td>
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
                        <FileIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{n.title}</p>
                        <p className="truncate text-xs text-slate-500">{n.fileName}</p>
                      </div>
                    </div>
                  </td>
                  <td className="num whitespace-nowrap text-slate-500">{formatFileSize(n.fileSize)}</td>
                  <td className="whitespace-nowrap text-slate-500">{formatDate(n.uploadedAt)}</td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <button onClick={() => handleDownload(n)} disabled={busyId === n.noteId}
                        className="btn btn-secondary btn-sm">
                        <DownloadIcon className="h-3.5 w-3.5" />
                        Download
                      </button>
                      <button onClick={() => handleDelete(n)} disabled={busyId === n.noteId}
                        className="btn btn-danger btn-sm">
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
