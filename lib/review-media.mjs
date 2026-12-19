export const reviewTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/webm',
  'video/quicktime',
];

export function fileError(file) {
  if (!reviewTypes.includes(file.type))
    return 'Choose a JPG, PNG, WebP, MP4, WebM or MOV file.';
  if (!file.size) return 'This file is empty.';
  const limit = file.type.startsWith('video/') ? 20 : 5;
  return file.size > limit * 1024 * 1024 ? 'Choose a file under ' + limit + ' MB.' : '';
}

export function reviewBody(fields, file, schema) {
  if (!file) return fields;
  const video = file.type.startsWith('video/');
  const keys = video
    ? ['video', 'videos', 'review_video']
    : ['image', 'photo', 'images', 'photos', 'review_image'];
  const key = [...keys, 'media', 'attachment'].find(
    (name) => schema?.[name] && !schema[name].read_only,
  );
  if (schema && !key)
    throw new Error(
      'This store does not accept this attachment. Remove it to submit a text review.',
    );
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.append(name, value);
  body.append(key || keys[0], file);
  return body;
}

export function reviewMedia(review) {
  const data = review?.review || review || {};
  const first = (value) => (Array.isArray(value) ? value[0] : value);
  const video = data.video || data.video_url || data.review_video || first(data.videos);
  const value =
    video ||
    data.image ||
    data.image_url ||
    data.photo ||
    data.review_image ||
    first(data.images) ||
    first(data.photos) ||
    first(data.media) ||
    data.attachment;
  const url = value?.url || value?.image || value?.video || value?.file || value;
  if (typeof url !== 'string' || !url) return null;
  return {
    url,
    video: Boolean(video || value?.video || /\.(mp4|webm|mov)([?#]|$)/i.test(url)),
  };
}
