import { get, set, del, keys } from 'idb-keyval';

// Save an image to the offline vault
export async function saveToVault(imageData, animalName = 'Unknown Animal') {
  const timestamp = Date.now();
  const scanData = {
    id: timestamp,
    image: imageData,
    name: animalName,
    date: new Date(timestamp).toLocaleString(),
  };
  
  await set(`scan_${timestamp}`, scanData);
  return scanData;
}

// Get all saved images
export async function getVaultItems() {
  const allKeys = await keys();
  const scanKeys = allKeys.filter(key => key.toString().startsWith('scan_'));
  
  const items = await Promise.all(scanKeys.map(key => get(key)));
  return items.sort((a, b) => b.id - a.id); // Newest first
}

// Delete an image after it's been successfully scanned
export async function removeFromVault(id) {
  await del(`scan_${id}`);
}