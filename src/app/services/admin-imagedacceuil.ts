
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AdminImagedacceuilService {

  private readonly apiUrl = 'http://localhost:3000/api/v1';

  constructor(private http: HttpClient) {}

  /**
   * Récupérer toutes les images de la page d'accueil
   * Administration
   */
  getImages(): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}/admin/content/hero`
    );
  }

  /**
   * Récupérer les images actives
   * Site public
   */
  getImagesActives(): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}/content/hero`
    );
  }

  /**
   * Télécharger une image sur le serveur
   */
  uploadImage(formData: FormData): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/admin/files`,
      formData
    );
  }

  /**
   * Ajouter une image à la page d'accueil
   */
  ajouterImage(data: any): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/admin/content/hero`,
      data
    );
  }

  /**
   * Modifier une image de la page d'accueil
   */
  modifierImage(id: string, data: any): Observable<any> {
    return this.http.patch<any>(
      `${this.apiUrl}/admin/content/hero/${id}`,
      data
    );
  }

  /**
   * Supprimer une image de la page d'accueil
   */
  supprimerImage(id: string): Observable<any> {
    return this.http.delete<any>(
      `${this.apiUrl}/admin/content/hero/${id}`
    );
  }

  /**
   * Construire l'URL d'affichage d'une image
   */
  getImageUrl(fileId: string): string {
    if (!fileId) {
      return 'assets/images/products/product-default.jpg';
    }

    return `${this.apiUrl}/files/${encodeURIComponent(fileId)}`;
  }
}
