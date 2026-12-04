import { useRef, useState } from 'react';
import { CheckCircle2, FileArchive, UploadCloud, X, AlertCircle } from 'lucide-react';
import { formatBytes } from '../utils/format';

export default function FileDropzone({ label, hint, file, onFile, error, disabled }) {
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handle = (f) => {
    if (f) onFile(f);
  };

  const status = error ? 'error' : file ? 'ready' : 'empty';

  return (
    <div className={`dropzone ${status} ${dragging ? 'dragging' : ''} ${disabled ? 'disabled' : ''}`}>
      <div className="dz-label">{label}</div>

      {file && !error ? (
        <div className="dz-file">
          <div className="dz-file-icon">
            <FileArchive size={22} />
          </div>
          <div className="dz-file-info">
            <strong title={file.name}>{file.name}</strong>
            <span>{formatBytes(file.size)}</span>
          </div>
          <span className="badge success small">
            <CheckCircle2 size={12} /> Ready
          </span>
          <button type="button" className="icon-btn" onClick={() => onFile(null)} disabled={disabled} aria-label={`Remove ${label}`}>
            <X size={16} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="dz-drop"
          disabled={disabled}
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handle(e.dataTransfer.files?.[0]);
          }}
        >
          <UploadCloud size={30} />
          <strong>Drag & drop a .zip here</strong>
          <span>or click to browse</span>
          {hint && <em>{hint}</em>}
        </button>
      )}

      {error && (
        <div className="dz-error">
          <AlertCircle size={15} /> {error}
          <button type="button" className="link" onClick={() => onFile(null)}>
            Clear
          </button>
        </div>
      )}

      <input
        ref={input}
        type="file"
        accept=".zip,application/zip,application/x-zip-compressed"
        hidden
        onChange={(e) => {
          handle(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
