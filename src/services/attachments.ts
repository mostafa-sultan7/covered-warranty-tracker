import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';

import { extensionOf, fileKind } from '@/features/warranty';
import { createId } from '@/lib/id';

/**
 * Attachments are always copied into the app's private document directory
 * under attachments/<productId>/. Picker and camera URIs are temporary and are
 * never stored. Only a path relative to the document directory is saved, so
 * files survive app updates that change the container path.
 */

const root = () => new Directory(Paths.document, 'attachments');

function productDir(productId: string): Directory {
  const d = new Directory(root(), productId);
  if (!d.exists) d.create({ intermediates: true });
  return d;
}

export function resolveFile(relativePath: string): File {
  return new File(Paths.document, relativePath);
}

export function fileExists(relativePath: string): boolean {
  try {
    return resolveFile(relativePath).exists;
  } catch {
    return false;
  }
}

export interface StoredFile {
  localFileUri: string;
  fileName: string;
  fileType: string;
}

async function copyIn(productId: string, sourceUri: string, displayName: string, mime: string | null): Promise<StoredFile> {
  const ext = extensionOf(displayName, extensionOf(sourceUri, mime === 'application/pdf' ? 'pdf' : 'jpg'));
  const stored = `${createId()}.${ext}`;
  const dest = new File(productDir(productId), stored);
  await new File(sourceUri).copy(dest);
  if (!dest.exists) throw new Error('The file could not be saved.');
  return { localFileUri: `attachments/${productId}/${stored}`, fileName: displayName || stored, fileType: mime ?? ext };
}

export type AddResult = { ok: true; file: StoredFile } | { ok: false; reason: 'cancelled' | 'denied' | 'error'; message?: string };

export async function addPhoto(productId: string, source: 'camera' | 'library'): Promise<AddResult> {
  try {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return { ok: false, reason: 'denied' };
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    const asset = res.canceled ? null : res.assets[0];
    if (!asset) return { ok: false, reason: 'cancelled' };
    const name = asset.fileName ?? `Photo ${new Date().toISOString().slice(0, 10)}.jpg`;
    return { ok: true, file: await copyIn(productId, asset.uri, name, asset.mimeType ?? 'image/jpeg') };
  } catch (e) {
    return { ok: false, reason: 'error', message: e instanceof Error ? e.message : String(e) };
  }
}

export async function addDocument(productId: string): Promise<AddResult> {
  try {
    const res = await File.pickFileAsync({ mimeTypes: ['application/pdf', 'image/*'] });
    if (res.canceled || !res.result) return { ok: false, reason: 'cancelled' };
    const picked = res.result;
    const name = picked.name || 'Document';
    return { ok: true, file: await copyIn(productId, picked.uri, name, picked.type || null) };
  } catch (e) {
    return { ok: false, reason: 'error', message: e instanceof Error ? e.message : String(e) };
  }
}

/** Opens a stored attachment with the system viewer (Quick Look / Android intent), falling back to the share sheet. */
export async function openAttachment(relativePath: string, title: string, mime: string): Promise<'opened' | 'missing' | 'unsupported'> {
  const f = resolveFile(relativePath);
  if (!f.exists) return 'missing';
  const mimeType = fileKind(mime) === 'pdf' ? 'application/pdf' : mime.includes('/') ? mime : undefined;
  try {
    if (await f.canPreview({ mimeType })) {
      await f.preview({ title, mimeType });
      return 'opened';
    }
  } catch {
    // fall through to sharing
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(f.uri, { mimeType, dialogTitle: title });
    return 'opened';
  }
  return 'unsupported';
}

export function deleteStoredFile(relativePath: string): void {
  try {
    const f = resolveFile(relativePath);
    if (f.exists) f.delete();
  } catch {
    // already gone
  }
}

export function deleteProductFiles(productId: string): void {
  try {
    const d = new Directory(root(), productId);
    if (d.exists) d.delete();
  } catch {
    // ignore
  }
}

export function deleteAllFiles(): void {
  try {
    const d = root();
    if (d.exists) d.delete();
  } catch {
    // ignore
  }
}
