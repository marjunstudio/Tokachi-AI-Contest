interface FacilityPhoto {
  src: string;
  alt: string;
}

type FacilityPhotos = readonly [FacilityPhoto] | readonly [FacilityPhoto, FacilityPhoto];

export const ONSEN_PHOTOS: Readonly<Partial<Record<string, FacilityPhotos>>> = {};
