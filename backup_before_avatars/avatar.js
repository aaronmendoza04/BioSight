// Profile photos reuse the existing public `sightings` bucket so students can
// upload without requiring a new Supabase bucket or storage policy.
export const AVATAR_BUCKET = 'sightings';
export const MAX_AVATAR_SOURCE_BYTES = 15 * 1024 * 1024;

export function isImageFile(file) {
  if (!file) return false;
  return (
    file.type?.startsWith('image/') ||
    /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(file.name || '')
  );
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('That image could not be read. Please try a JPG or PNG photo.'));
    };

    image.src = objectUrl;
  });
}

/**
 * Centre-crops an image to a square and compresses it to a small JPEG.
 * Keeps profile photos lightweight on mobile data and in Supabase storage.
 */
export async function prepareAvatarImage(file, maxDimension = 512) {
  if (!file) throw new Error('Please choose a photo first.');
  if (!isImageFile(file)) {
    throw new Error('Please choose an image file.');
  }
  if (file.size > MAX_AVATAR_SOURCE_BYTES) {
    throw new Error('That photo is too large. Please choose one under 15 MB.');
  }

  const image = await loadImage(file);
  const side = Math.min(image.width, image.height);
  if (!side) throw new Error('That image has no readable dimensions.');

  const size = Math.min(maxDimension, side);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser could not process that image.');

  // JPEG has no transparency, so fill first to avoid black edges on PNGs.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, size, size);
  context.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size
  );

  const blob = await new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', 0.9);
  });
  if (!blob) throw new Error('Your browser could not compress that image.');

  return new File([blob], `avatar-${Date.now()}.jpg`, { type: 'image/jpeg' });
}

export async function uploadAvatar(supabase, userId, file) {
  if (!userId) throw new Error('You need to be signed in to change your photo.');

  const filePath = `avatars/${userId}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.jpg`;

  const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(filePath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || 'image/jpeg',
  });

  if (error) {
    throw new Error(
      error.message ||
        'Could not upload your photo. Please check your connection and try again.'
    );
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(filePath);

  if (!publicUrl) throw new Error('Could not create a link for your photo.');
  return publicUrl;
}

/**
 * Best-effort cleanup of the previous avatar. Safe to ignore if the storage
 * policy does not allow deletes for the signed-in user.
 */
export async function deleteAvatarByUrl(supabase, publicUrl) {
  if (!publicUrl) return;

  const marker = `/storage/v1/object/public/${AVATAR_BUCKET}/`;
  const markerIndex = publicUrl.indexOf(marker);
  if (markerIndex === -1) return;

  const filePath = decodeURIComponent(
    publicUrl.slice(markerIndex + marker.length).split('?')[0]
  );
  if (!filePath) return;

  await supabase.storage.from(AVATAR_BUCKET).remove([filePath]);
}
