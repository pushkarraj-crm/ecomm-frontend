'use client';
import { useEffect, useState } from 'react';
import { media } from '@/lib/api.mjs';
import { reviewMedia, fileError, reviewTypes } from '@/lib/review-media.mjs';
import styles from './orders.module.css';

export function ReviewMedia({ review }) {
  const asset = reviewMedia(review);
  const src = media(asset?.url);
  if (!src) return null;
  return asset.video ? (
    <video className={styles.attachment} src={src} controls preload="metadata" />
  ) : (
    <a href={src} target="_blank" rel="noreferrer">
      <img
        className={styles.attachment}
        src={src}
        loading="lazy"
        alt="Customer review"
      />
    </a>
  );
}

export function ReviewUpload({ file, change }) {
  const [src, setSrc] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <div className={styles.upload}>
      <label>
        <strong>＋ Add a photo or video</strong>
        <small>Optional · Photo up to 5 MB or video up to 20 MB</small>
        <input
          type="file"
          accept={reviewTypes.join(',')}
          onChange={(event) => {
            const next = event.target.files[0];
            event.target.value = '';
            if (!next) return;
            const issue = fileError(next);
            setError(issue);
            if (!issue) change(next);
          }}
        />
      </label>
      {file && (
        <>
          {src &&
            (file.type.startsWith('video/') ? (
              <video controls src={src} className={styles.attachment} />
            ) : (
              <img src={src} alt="Review preview" className={styles.attachment} />
            ))}
          <small>{file.name} · Visible publicly with your review</small>
          <button
            type="button"
            onClick={() => {
              change(null);
              setError('');
              setSrc('');
            }}
          >
            Remove file
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
