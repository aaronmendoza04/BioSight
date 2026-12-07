import { isImageFile } from './avatar';

// Manual community posts live in the existing sightings table so likes,
// comments, and notifications keep working. This marker distinguishes them
// from AI-scanned wildlife sightings.
export const COMMUNITY_POST_MARKER = 'Community Post';
export const COMMUNITY_BUCKET = 'sightings';
export const MAX_COMMUNITY_IMAGE_BYTES = 15 * 1024 * 1024;

export function isCommunityPost(post) {
  return Boolean(
    post &&
      (post.post_type === 'community' ||
        post.species_name === COMMUNITY_POST_MARKER ||
        post.common_name === COMMUNITY_POST_MARKER)
  );
}

export function getCommunityCaption(post) {
  if (!post) return '';
  if (isCommunityPost(post)) {
    return post.description || post.caption || '';
  }
  return `Just discovered a ${post.common_name || 'species'}! It is considered ${
    post.danger_level || 'Unknown'
  }.`;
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
 * Resizes a community photo while preserving its aspect ratio, then converts
 * it to a compact JPEG before upload.
 */
export async function prepareCommunityImage(file, maxDimension = 1280) {
  if (!file) throw new Error('Please choose a photo first.');
  if (!isImageFile(file)) throw new Error('Please choose an image file.');
  if (file.size > MAX_COMMUNITY_IMAGE_BYTES) {
    throw new Error('That photo is too large. Please choose one under 15 MB.');
  }

  const image = await loadImage(file);
  const largestSide = Math.max(image.width, image.height);
  if (!largestSide) throw new Error('That image has no readable dimensions.');

  const scale = Math.min(1, maxDimension / largestSide);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser could not process that image.');

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  const blob = await new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', 0.86);
  });
  if (!blob) throw new Error('Your browser could not compress that image.');

  return new File([blob], `community-${Date.now()}.jpg`, { type: 'image/jpeg' });
}

export async function uploadCommunityImage(supabase, userId, file) {
  if (!userId) throw new Error('You need to be signed in to add a photo.');

  const filePath = `community/${userId}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.jpg`;

  const { error } = await supabase.storage.from(COMMUNITY_BUCKET).upload(filePath, file, {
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
  } = supabase.storage.from(COMMUNITY_BUCKET).getPublicUrl(filePath);

  if (!publicUrl) throw new Error('Could not create a link for your photo.');
  return publicUrl;
}

export async function deleteCommunityImageByUrl(supabase, publicUrl) {
  if (!publicUrl) return;

  const marker = `/storage/v1/object/public/${COMMUNITY_BUCKET}/`;
  const markerIndex = publicUrl.indexOf(marker);
  if (markerIndex === -1) return;

  const filePath = decodeURIComponent(
    publicUrl.slice(markerIndex + marker.length).split('?')[0]
  );
  if (!filePath) return;

  await supabase.storage.from(COMMUNITY_BUCKET).remove([filePath]);
}
