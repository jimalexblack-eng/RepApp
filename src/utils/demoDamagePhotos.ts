import skiBaseScratchImg from '../assets/images/ski_base_scratch_inspection_1797703298779.jpg';
import skiBootBuckleImg from '../assets/images/ski_boot_buckle_inspection_1797703301122.jpg';

const DEMO_PHOTO_MAP: Record<string, string> = {
  'demo:ski_base_scratch': skiBaseScratchImg,
  'demo:ski_boot_buckle': skiBootBuckleImg,
};

/**
 * Resolves symbolic demo photo tokens to bundled Vite image URLs while passing
 * real user-captured data URLs straight through unchanged.
 */
export function resolveDamagePhotoSrc(dataUrl: string): string {
  return DEMO_PHOTO_MAP[dataUrl] ?? dataUrl;
}
