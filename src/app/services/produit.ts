
import { Injectable } from '@angular/core';

import {
  HttpClient,
  HttpParams,
  HttpHeaders
} from '@angular/common/http';

import { Observable } from 'rxjs';

import {
  Produit,
  ProduitRequest,
  ProduitResponse,
  ProduitsListResponse,
  ProduitStatus
} from '../models/produit';

/**
 * Filtres de recherche des produits.
 */
export interface ProduitFiltres {
  minPrice?: number;
  maxPrice?: number;
  size?: string;
  color?: string;
  brand?: string;
  inStock?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ProduitsService {

  private readonly apiUrl = 'http://localhost:3000/api/v1';

  // private readonly apiUrl = 'http://localhost:3000/api/v1';

  constructor(
    private http: HttpClient
  ) {}

  // ============================================================
  // AUTHENTIFICATION API
  // ============================================================

  private getHeaders(): HttpHeaders {

    const token = localStorage.getItem('accessToken');

    if (!token) {
      console.warn('Token accessToken introuvable.');
      return new HttpHeaders();
    }

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  // ============================================================
  // CONSTRUCTION DES PARAMÈTRES
  // ============================================================

  private construireFiltres(
    params: HttpParams,
    filtres?: ProduitFiltres
  ): HttpParams {

    if (!filtres) {
      return params;
    }

    if (
      filtres.minPrice !== undefined &&
      filtres.minPrice !== null &&
      Number.isFinite(filtres.minPrice)
    ) {
      params = params.set(
        'minPrice',
        filtres.minPrice.toString()
      );
    }

    if (
      filtres.maxPrice !== undefined &&
      filtres.maxPrice !== null &&
      Number.isFinite(filtres.maxPrice)
    ) {
      params = params.set(
        'maxPrice',
        filtres.maxPrice.toString()
      );
    }

    if (filtres.size?.trim()) {
      params = params.set(
        'size',
        filtres.size.trim()
      );
    }

    if (filtres.color?.trim()) {
      params = params.set(
        'color',
        filtres.color.trim()
      );
    }

    if (filtres.brand?.trim()) {
      params = params.set(
        'brand',
        filtres.brand.trim()
      );
    }

    if (filtres.inStock !== undefined) {
      params = params.set(
        'inStock',
        String(filtres.inStock)
      );
    }

    return params;
  }

  private construireParametres(
    page: number,
    limit: number,
    categoryId?: string,
    search: string = '',
    filtres?: ProduitFiltres
  ): HttpParams {

    let params = new HttpParams()
      .set('page', String(page))
      .set('limit', String(limit));

    if (categoryId?.trim()) {
      params = params.set(
        'categoryId',
        categoryId.trim()
      );
    }

    if (search.trim()) {
      params = params.set(
        'search',
        search.trim()
      );
    }

    return this.construireFiltres(params, filtres);
  }

  // ============================================================
  // LISTE DES PRODUITS ADMIN
  // ============================================================

  getProduits(
    page: number = 1,
    limit: number = 20,
    categoryId?: string,
    search: string = '',
    status?: ProduitStatus,
    filtres?: ProduitFiltres
  ): Observable<ProduitsListResponse> {

    let params = this.construireParametres(
      page,
      limit,
      categoryId,
      search,
      filtres
    );

    if (status) {
      params = params.set('status', status);
    }

    console.log(
      'PARAMÈTRES PRODUITS :',
      params.toString()
    );

    return this.http.get<ProduitsListResponse>(
      `${this.apiUrl}/admin/products`,
      {
        params,
        headers: this.getHeaders(),
        withCredentials: true
      }
    );
  }

  // ============================================================
  // CATALOGUE PUBLIC
  // ============================================================

  getCatalogueProduits(
    page: number = 1,
    limit: number = 20,
    categoryId?: string,
    search: string = '',
    filtres?: ProduitFiltres
  ): Observable<ProduitsListResponse> {

    const params = this.construireParametres(
      page,
      limit,
      categoryId,
      search,
      filtres
    );

    return this.http.get<ProduitsListResponse>(
      `${this.apiUrl}/products`,
      {
        params,
        headers: this.getHeaders(),
        withCredentials: true
      }
    );
  }

  // ============================================================
  // PRODUITS PAR CATÉGORIE
  // ============================================================

  getProduitsParCategorie(
    categoryId: string,
    page: number = 1,
    limit: number = 20,
    filtres?: ProduitFiltres
  ): Observable<ProduitsListResponse> {

    return this.getProduits(
      page,
      limit,
      categoryId,
      '',
      undefined,
      filtres
    );
  }

  // ============================================================
  // DÉTAIL D'UN PRODUIT
  // ============================================================

  getProduit(
    id: string
  ): Observable<ProduitResponse> {

    return this.http.get<ProduitResponse>(
      `${this.apiUrl}/admin/products/${encodeURIComponent(id)}`,
      {
        headers: this.getHeaders(),
        withCredentials: true
      }
    );
  }

  // ============================================================
  // CRÉATION D'UN PRODUIT
  // ============================================================

  createProduit(
    data: ProduitRequest
  ): Observable<ProduitResponse> {

    return this.http.post<ProduitResponse>(
      `${this.apiUrl}/admin/products`,
      data,
      {
        headers: this.getHeaders(),
        withCredentials: true
      }
    );
  }

  // ============================================================
  // MODIFICATION D'UN PRODUIT
  // ============================================================

  updateProduit(
    id: string,
    data: ProduitRequest
  ): Observable<ProduitResponse> {

    return this.http.patch<ProduitResponse>(
      `${this.apiUrl}/admin/products/${encodeURIComponent(id)}`,
      data,
      {
        headers: this.getHeaders(),
        withCredentials: true
      }
    );
  }

  // ============================================================
  // SUPPRESSION / ARCHIVAGE
  // ============================================================

  deleteProduit(
    id: string
  ): Observable<ProduitResponse> {

    return this.http.delete<ProduitResponse>(
      `${this.apiUrl}/admin/products/${encodeURIComponent(id)}`,
      {
        headers: this.getHeaders(),
        withCredentials: true
      }
    );
  }

  // ============================================================
  // AJOUT D'UNE VARIANTE
  // ============================================================

  ajouterVariante(
    productId: string,
    data: {
      sku: string;
      name: string;
      size?: string;
      color?: string;
      model?: string;
      price: number;
      compareAtPrice?: number | null;
      isActive?: boolean;
      initialQuantity?: number;
      lowStockThreshold?: number;
    }
  ): Observable<any> {

    return this.http.post(
      `${this.apiUrl}/admin/products/${encodeURIComponent(productId)}/variants`,
      data,
      {
        headers: this.getHeaders(),
        withCredentials: true
      }
    );
  }

  // ============================================================
  // MODIFICATION D'UNE VARIANTE
  // ============================================================

  modifierVariante(
    productId: string,
    variantId: string,
    data: {
      sku: string;
      name: string;
      size?: string;
      color?: string;
      model?: string;
      price: number;
      compareAtPrice?: number | null;
      isActive?: boolean;
      lowStockThreshold?: number;
    }
  ): Observable<any> {

    return this.http.patch(
      `${this.apiUrl}/admin/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
      data,
      {
        headers: this.getHeaders(),
        withCredentials: true
      }
    );
  }

  // ============================================================
  // SUPPRESSION / DÉSACTIVATION D'UNE VARIANTE
  // ============================================================

  supprimerVariante(
    productId: string,
    variantId: string
  ): Observable<any> {

    return this.http.delete(
      `${this.apiUrl}/admin/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
      {
        headers: this.getHeaders(),
        withCredentials: true
      }
    );
  }
}
