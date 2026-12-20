import { blobStorage } from "../integrations/blobStorage";
import { personPhotoRepository } from "../repositories/personPhotoRepository";
import { processUploadedImage } from "../utils/imageProcessing";

export const personPhotoService = {
  async upload(rawBuffer: Buffer) {
    const { buffer, contentType } = await processUploadedImage(rawBuffer);
    const { url } = await blobStorage.storeUpload("person-photos", buffer, contentType);
    return personPhotoRepository.create(url);
  },

  list() {
    return personPhotoRepository.findAll();
  },

  remove(id: string) {
    return personPhotoRepository.delete(id);
  },
};
