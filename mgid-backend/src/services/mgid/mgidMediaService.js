import { mgidApiClient } from './mgidApiClient.js';

export class MgidMediaService {
  constructor(client = mgidApiClient) {
    this.client = client;
  }

  /**
   * POST /v2/ads/account/{clientId}/media
   * Downloads an image from the given URL and adds it to the client's media library.
   * @param {number} clientId
   * @param {string} token
   * @param {string} url
   */
  uploadMedia(clientId, token, url) {
    return this.client.post(`/v2/ads/account/${clientId}/media`, {
      token,
      data: { url }
    });
  }
}

export const mgidMediaService = new MgidMediaService();
