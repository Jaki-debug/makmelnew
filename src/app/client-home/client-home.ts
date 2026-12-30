import {
  Component,
  OnInit,
  OnDestroy
} from '@angular/core';

import { Router } from '@angular/router';
import { Subject } from 'rxjs';

import {
  finalize,
  take,
  takeUntil
} from 'rxjs/operators';

import { Produit } from '../models/produit';
import { Categorie } from '../models/categorie';

import { ClientCategoriesService } from '../services/client-categories';
import { ClientProduitsService } from '../services/client-produits';
import { AdminImagedacceuilService } from '../services/admin-imagedacceuil';

interface ProduitHome extends Produit {
  imageUrl?: string;
  imageFileId?: string;
}

interface CategorieHome extends Categorie {
  imageUrl?: string;
  imageFileId?: string;
}

interface HeroSlide {
  id: string;
  title?: string;
  subtitle?: string;
  description?: string;
  imageUrl: string;
  imageFileId?: string;
  link?: string;
  sortOrder?: number;
  isActive: boolean;
}

@Component({
  selector: 'app-client-home',
  standalone: false,
  templateUrl: './client-home.html',
  styleUrl: './client-home.css'
})
export class ClientHome implements OnInit, OnDestroy {

  // URL API : à remplacer par l'URL de production au déploiement.
  private readonly apiBaseUrl = 'http://localhost:3000';

  produitsPopulaires: ProduitHome[] = [];
  categories: CategorieHome[] = [];
  slidesAccueil: HeroSlide[] = [];

  slideActuelle = 0;

  chargementProduits = false;
  chargementCategories = false;
  chargementSlides = false;

  erreurProduits = '';
  erreurCategories = '';
  erreurSlides = '';

  // Image par défaut du HERO.
  private readonly imageHeroParDefaut =
    'assets/images/hero-default.png';

  // Image par défaut des produits et catégories.
  private readonly imageParDefaut =
    'assets/images/products/product-default.jpg';

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly router: Router,
    private readonly categoriesService: ClientCategoriesService,
    private readonly produitsService: ClientProduitsService,
    private readonly adminImageService: AdminImagedacceuilService
  ) {}

  ngOnInit(): void {
    this.chargerSlidesAccueil();
    this.chargerCategories();
    this.chargerProduits();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // =====================================================
  // CHARGEMENT DES IMAGES D'ACCUEIL
  // =====================================================

  chargerSlidesAccueil(): void {

    if (this.chargementSlides) {
      return;
    }

    this.chargementSlides = true;
    this.erreurSlides = '';

    this.adminImageService
      .getImagesActives()
      .pipe(
        take(1),
        takeUntil(this.destroy$),
        finalize(() => {
          this.chargementSlides = false;
        })
      )
      .subscribe({

        next: (reponse: any) => {

          console.log('RÉPONSE API IMAGES ACCUEIL :', reponse);

          if (reponse?.success === false) {
            this.afficherHeroParDefaut();

            this.erreurSlides =
              reponse?.error?.message ||
              reponse?.message ||
              'Impossible de charger les images d’accueil.';

            return;
          }

          const slidesBackend = this.extraireListe<any>(
            reponse,
            ['slides', 'heroSlides', 'hero', 'images']
          );

          console.log('SLIDES EXTRAITS :', slidesBackend);

          this.slidesAccueil = slidesBackend
            .filter((slide: any) => slide?.isActive !== false)
            .map((slide: any): HeroSlide => {

              const fileId = this.getHeroFileId(slide);

              const urlExistante =
                slide?.imageUrl ||
                slide?.image_url ||
                slide?.image?.url ||
                slide?.file?.url ||
                slide?.url ||
                '';

              const imageUrl = fileId
                ? this.construireUrlFichier(fileId)
                : (
                    urlExistante
                      ? this.normaliserUrlImage(urlExistante)
                      : this.imageHeroParDefaut
                  );

              return {
                ...slide,
                id: String(slide.id ?? slide._id ?? ''),
                title: slide.title ?? slide.titre ?? '',
                subtitle: slide.subtitle ?? slide.sousTitre ?? '',
                description: slide.description ?? '',
                imageFileId: fileId || undefined,
                imageUrl,
                sortOrder: Number(
                  slide.sortOrder ??
                  slide.sort_order ??
                  0
                ),
                isActive: slide.isActive !== false
              };
            })
            .sort((a, b) =>
              (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
            );

          this.slideActuelle = 0;

          // Aucune image active : afficher le HERO par défaut.
          if (this.slidesAccueil.length === 0) {
            this.afficherHeroParDefaut();
          }

          console.log('SLIDES ACCUEIL NORMALISÉS :', this.slidesAccueil);
        },

        error: (error: any) => {

          console.error('ERREUR CHARGEMENT SLIDES ACCUEIL :', error);

          this.afficherHeroParDefaut();

          this.erreurSlides =
            error?.error?.error?.message ||
            error?.error?.message ||
            'Impossible de charger les images de la page d’accueil.';
        }
      });
  }

  // =====================================================
  // AFFICHER LE HERO PAR DÉFAUT
  // =====================================================

  private afficherHeroParDefaut(): void {

    this.slidesAccueil = [
      {
        id: 'hero-default',
        title: '',
        subtitle: '',
        description: '',
        imageUrl: this.imageHeroParDefaut,
        isActive: true,
        sortOrder: 0
      }
    ];

    this.slideActuelle = 0;
  }

  // =====================================================
  // IDENTIFIANT FICHIER HERO
  // =====================================================

  private getHeroFileId(slide: any): string {

    const valeur =
      slide?.fileId ||
      slide?.file_id ||
      slide?.imageFileId ||
      slide?.image_file_id ||
      slide?.imageId ||
      slide?.image_id ||
      slide?.image?.fileId ||
      slide?.image?.file_id ||
      slide?.image?.file?.id ||
      slide?.file?.id ||
      slide?.file?._id ||
      '';

    if (valeur && typeof valeur === 'object') {
      return String(
        valeur.id ??
        valeur._id ??
        valeur.fileId ??
        ''
      );
    }

    return valeur ? String(valeur) : '';
  }

  // =====================================================
  // CARROUSEL
  // =====================================================

  slideSuivant(): void {

    if (this.slidesAccueil.length <= 1) return;

    this.slideActuelle =
      (this.slideActuelle + 1) % this.slidesAccueil.length;
  }

  slidePrecedent(): void {

    if (this.slidesAccueil.length <= 1) return;

    this.slideActuelle =
      (this.slideActuelle - 1 + this.slidesAccueil.length) %
      this.slidesAccueil.length;
  }

  allerAuSlide(index: number): void {

    if (index >= 0 && index < this.slidesAccueil.length) {
      this.slideActuelle = index;
    }
  }

  imageErreurHero(slide: HeroSlide): void {

    if (slide && slide.imageUrl !== this.imageHeroParDefaut) {
      slide.imageUrl = this.imageHeroParDefaut;
    }
  }

  cliquerSlide(slide: HeroSlide): void {

    if (!slide?.link) {
      this.rechercher();
      return;
    }

    if (slide.link.startsWith('/')) {
      this.router.navigateByUrl(slide.link);
      return;
    }

    this.rechercher();
  }

  // =====================================================
  // CHARGEMENT CATÉGORIES
  // =====================================================

  chargerCategories(): void {

    if (this.chargementCategories) return;

    this.chargementCategories = true;
    this.erreurCategories = '';

    this.categoriesService
      .getCategories()
      .pipe(
        take(1),
        takeUntil(this.destroy$),
        finalize(() => {
          this.chargementCategories = false;
        })
      )
      .subscribe({

        next: (reponse: any) => {

          if (reponse?.success === false) {
            this.categories = [];

            this.erreurCategories =
              reponse?.message ||
              'Impossible de charger les catégories.';

            return;
          }

          const categoriesBackend = this.extraireListe<any>(
            reponse,
            ['categories', 'category', 'catégories']
          );

          const categoriesNormalisees =
            this.normaliserCategories(categoriesBackend);

          this.categories = categoriesNormalisees.filter(
            (categorie: CategorieHome) =>
              this.estCategoriePrincipale(categorie)
          );
        },

        error: (error: any) => {

          console.error('ERREUR CHARGEMENT CATÉGORIES :', error);

          this.categories = [];

          this.erreurCategories =
            error?.status === 0
              ? 'Le serveur local est inaccessible.'
              : (
                  error?.error?.error?.message ||
                  error?.error?.message ||
                  'Impossible de charger les catégories. Réessayez.'
                );
        }
      });
  }

  private estCategoriePrincipale(categorie: CategorieHome): boolean {

    const parentId = categorie.parentId;

    return (
      parentId === null ||
      parentId === undefined ||
      String(parentId).trim() === ''
    );
  }

  private normaliserCategories(liste: any[]): CategorieHome[] {

    const resultat = new Map<string, CategorieHome>();

    const parcourir = (
      elements: any[],
      parentIdHerite: string | null = null
    ): void => {

      for (const element of elements) {

        if (!element || typeof element !== 'object') continue;

        const idBrut = element.id ?? element._id;

        if (idBrut === null || idBrut === undefined) continue;

        const nom = element.name ?? element.nom;

        if (typeof nom !== 'string' || nom.trim() === '') continue;

        const id = String(idBrut);

        const parentBrut =
          element.parentId ??
          element.parent_id ??
          element.parentCategoryId ??
          element.parent_category_id ??
          element.parent?.id ??
          element.parent?._id ??
          parentIdHerite ??
          null;

        const parentId =
          parentBrut === null || parentBrut === undefined || parentBrut === ''
            ? null
            : (
                typeof parentBrut === 'object'
                  ? String(parentBrut.id ?? parentBrut._id ?? '') || null
                  : String(parentBrut)
              );

        const estActive =
          element.isActive !== false &&
          element.is_active !== false &&
          element.active !== false;

        const imageFileId = this.getCategoryFileId(element);

        const imageUrlExistante =
          this.getExistingCategoryImageUrl(element);

        const imageUrl = imageFileId
          ? this.construireUrlFichier(imageFileId)
          : (imageUrlExistante || this.imageParDefaut);

        const categorie = {
          ...element,
          id,
          name: nom.trim(),
          parentId,
          description: element.description ?? null,
          imageId:
            imageFileId ||
            element.imageId ||
            element.image_id ||
            null,
          imageFileId: imageFileId || undefined,
          imageUrl,
          sortOrder: Number(element.sortOrder ?? element.sort_order ?? 0),
          isActive: estActive,
          parent: element.parent
            ? {
                ...element.parent,
                id: String(element.parent.id ?? element.parent._id ?? '')
              }
            : null
        } as CategorieHome;

        if (estActive) {
          resultat.set(id, categorie);
        }

        const enfants =
          element.children ??
          element.subcategories ??
          element.subCategories ??
          element.sub_categories ??
          [];

        if (Array.isArray(enfants)) {
          parcourir(enfants, id);
        }
      }
    };

    parcourir(Array.isArray(liste) ? liste : []);

    return Array.from(resultat.values()).sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
  }

  // =====================================================
  // CHARGEMENT PRODUITS
  // =====================================================

  chargerProduits(): void {

    if (this.chargementProduits) return;

    this.chargementProduits = true;
    this.erreurProduits = '';

    this.produitsService
      .getProduits(1, 8, '')
      .pipe(
        take(1),
        takeUntil(this.destroy$),
        finalize(() => {
          this.chargementProduits = false;
        })
      )
      .subscribe({

        next: (reponse: any) => {

          if (reponse?.success === false) {
            this.produitsPopulaires = [];

            this.erreurProduits =
              reponse?.message ||
              'Impossible de charger les produits.';

            return;
          }

          const produitsBackend = this.extraireListe<any>(
            reponse,
            ['products', 'produits', 'product']
          );

          this.produitsPopulaires = produitsBackend.map(
            (produit: any): ProduitHome => {

              const fileId = this.getFileId(produit);

              const imageUrl = fileId
                ? this.construireUrlFichier(fileId)
                : this.getExistingImageUrl(produit);

              return {
                ...produit,
                id: produit.id ?? produit._id,
                imageFileId: fileId || undefined,
                imageUrl: imageUrl || this.imageParDefaut
              } as ProduitHome;
            }
          );
        },

        error: (error: any) => {

          console.error('ERREUR CHARGEMENT PRODUITS :', error);

          this.produitsPopulaires = [];

          this.erreurProduits =
            error?.status === 0
              ? 'Le serveur local est inaccessible.'
              : (
                  error?.error?.error?.message ||
                  error?.error?.message ||
                  error?.message ||
                  'Impossible de charger les produits. Réessayez.'
                );
        }
      });
  }

  // =====================================================
  // EXTRACTION DES LISTES API
  // =====================================================

  private extraireListe<T>(
    reponse: unknown,
    clesMetier: string[],
    profondeur = 0
  ): T[] {

    if (Array.isArray(reponse)) return reponse as T[];

    if (
      !reponse ||
      typeof reponse !== 'object' ||
      profondeur > 6
    ) {
      return [];
    }

    const objet = reponse as Record<string, unknown>;

    const clesListes = [
      ...clesMetier,
      'items',
      'results',
      'docs',
      'content',
      'records'
    ];

    for (const cle of clesListes) {

      const valeur = objet[cle];

      if (Array.isArray(valeur)) {
        return valeur as T[];
      }
    }

    const clesEnveloppes = [
      'data',
      'result',
      'payload',
      'response'
    ];

    for (const cle of clesEnveloppes) {

      const valeur = objet[cle];

      if (valeur !== null && typeof valeur === 'object') {

        const resultat = this.extraireListe<T>(
          valeur,
          clesMetier,
          profondeur + 1
        );

        if (resultat.length > 0) return resultat;

        if (Array.isArray(valeur)) return valeur as T[];
      }
    }

    return [];
  }

  // =====================================================
  // URL LOCALE DES FICHIERS
  // =====================================================

  private construireUrlFichier(fileId: string): string {

    return `${this.apiBaseUrl}/api/v1/files/${encodeURIComponent(fileId)}`;
  }

  private normaliserUrlImage(url: string): string {

    if (!url) return '';

    const urlNettoyee = url.trim();

    try {

      const parsedUrl = new URL(urlNettoyee, this.apiBaseUrl);

      if (
        parsedUrl.hostname === 'api.commecheznous.fr' ||
        parsedUrl.hostname === 'localhost' ||
        parsedUrl.hostname === '127.0.0.1'
      ) {
        return `${this.apiBaseUrl}${parsedUrl.pathname}${parsedUrl.search}`;
      }

      return urlNettoyee;

    } catch {
      return urlNettoyee;
    }
  }

  // =====================================================
  // IMAGES CATÉGORIES
  // =====================================================

  private getCategoryFileId(categorie: any): string {

    const image =
      categorie?.image ??
      categorie?.imageFile ??
      categorie?.image_file ??
      null;

    const valeur =
      categorie?.imageFileId ||
      categorie?.image_file_id ||
      categorie?.imageId ||
      categorie?.image_id ||
      categorie?.primaryImageFileId ||
      categorie?.primary_image_file_id ||
      image?.fileId ||
      image?.file_id ||
      image?.file?.id ||
      image?.file?._id ||
      image?.file?.fileId ||
      categorie?.images?.[0]?.fileId ||
      categorie?.images?.[0]?.file_id ||
      categorie?.images?.[0]?.file?.id ||
      null;

    if (valeur && typeof valeur === 'object') {

      const id =
        valeur.id ??
        valeur._id ??
        valeur.fileId ??
        valeur.file_id;

      return id == null ? '' : String(id);
    }

    return valeur == null ? '' : String(valeur);
  }

  private getExistingCategoryImageUrl(categorie: any): string {

    let url =
      categorie?.imageUrl ||
      categorie?.imageURL ||
      categorie?.image_url ||
      categorie?.image?.url ||
      categorie?.image?.imageUrl ||
      categorie?.imageFile?.url ||
      categorie?.image_file?.url ||
      categorie?.images?.[0]?.url ||
      '';

    if (typeof url !== 'string') return '';

    url = url.trim();

    return url ? this.normaliserUrlImage(url) : '';
  }

  imageErreurCategorie(categorie: CategorieHome): void {

    if (categorie) {
      categorie.imageUrl = this.imageParDefaut;
    }
  }

  // =====================================================
  // IMAGES PRODUITS
  // =====================================================

  getFileId(produit: any): string {

    const valeur =
      produit?.primaryImageFileId ||
      produit?.primary_image_file_id ||
      produit?.primaryImage?.fileId ||
      produit?.primaryImage?.file_id ||
      produit?.primaryImage?.file?.id ||
      produit?.primaryImage?.file?._id ||
      produit?.imageFileId ||
      produit?.image_file_id ||
      produit?.imageId ||
      produit?.image_id ||
      produit?.image?.fileId ||
      produit?.image?.file_id ||
      produit?.image?.file?.id ||
      produit?.image?.file?._id ||
      produit?.images?.[0]?.fileId ||
      produit?.images?.[0]?.file_id ||
      produit?.images?.[0]?.file?.id ||
      produit?.productImages?.[0]?.fileId ||
      produit?.productImages?.[0]?.file?.id ||
      '';

    if (valeur && typeof valeur === 'object') {

      const id =
        valeur.id ??
        valeur._id ??
        valeur.fileId ??
        valeur.file_id;

      return id == null ? '' : String(id);
    }

    return valeur == null ? '' : String(valeur);
  }

  getExistingImageUrl(produit: any): string {

    const url =
      produit?.primaryImageUrl ||
      produit?.primary_image_url ||
      produit?.primaryImage?.url ||
      produit?.primaryImage?.imageUrl ||
      produit?.imageUrl ||
      produit?.imageURL ||
      produit?.image_url ||
      produit?.image?.url ||
      produit?.image?.imageUrl ||
      produit?.images?.[0]?.url ||
      produit?.images?.[0]?.imageUrl ||
      produit?.productImages?.[0]?.url ||
      '';

    if (typeof url !== 'string') return '';

    const urlNettoyee = url.trim();

    return urlNettoyee
      ? this.normaliserUrlImage(urlNettoyee)
      : '';
  }

  getImage(produit: ProduitHome): string {

    return produit?.imageUrl || this.imageParDefaut;
  }

  imageErreur(produit: ProduitHome): void {

    if (produit) {
      produit.imageUrl = this.imageParDefaut;
    }
  }

  // =====================================================
  // INFORMATIONS PRODUITS
  // =====================================================

  nomProduit(produit: Produit): string {

    const p = produit as any;

    const nom =
      p?.name ??
      p?.nom ??
      p?.title ??
      p?.titre ??
      p?.productName ??
      p?.product_name ??
      p?.nomProduit;

    return typeof nom === 'string' && nom.trim() !== ''
      ? nom.trim()
      : 'Produit';
  }

  descriptionProduit(produit: Produit): string {

    const p = produit as any;

    const description =
      p?.shortDescription ??
      p?.short_description ??
      p?.description ??
      p?.resume ??
      p?.details;

    return typeof description === 'string'
      ? description.trim()
      : '';
  }

  prixProduit(produit: Produit): string {

    const p = produit as any;

    const brut =
      p?.minPrice ??
      p?.price ??
      p?.prix ??
      p?.sellingPrice ??
      p?.selling_price ??
      p?.salePrice ??
      p?.sale_price ??
      p?.unitPrice ??
      p?.unit_price;

    const montant =
      typeof brut === 'object' && brut !== null
        ? (brut.amount ?? brut.value ?? brut.price)
        : brut;

    if (montant === null || montant === undefined || montant === '') {
      return '';
    }

    const nombre = Number(montant);

    if (!Number.isFinite(nombre)) return String(montant);

    return (
      new Intl.NumberFormat('fr-FR', {
        maximumFractionDigits: 0
      }).format(nombre) + ' FCFA'
    );
  }

  // =====================================================
  // NAVIGATION
  // =====================================================

  rechercher(): void {

    this.router.navigate(['/client/produitcatalogue']);
  }

  voirCategorie(categorie: Categorie): void {

    const valeur = categorie as any;
    const id = valeur?.id ?? valeur?._id;

    if (
      id === undefined ||
      id === null ||
      String(id).trim() === ''
    ) {
      return;
    }

    this.router.navigate(
      ['/client/produitcatalogue'],
      {
        queryParams: {
          category: String(id)
        }
      }
    );
  }

  voirProduit(produit: Produit): void {

    const valeur = produit as any;
    const id = valeur?.id ?? valeur?._id;

    if (
      id === undefined ||
      id === null ||
      String(id).trim() === ''
    ) {
      return;
    }

    this.router.navigate(['/client/produit', String(id)]);
  }

  suivreCategorie(
    index: number,
    categorie: Categorie
  ): string | number {

    const valeur = categorie as any;

    return valeur?.id ?? valeur?._id ?? index;
  }

  suivreProduit(
    index: number,
    produit: Produit
  ): string | number {

    const valeur = produit as any;

    return valeur?.id ?? valeur?._id ?? index;
  }

  ajouterAuPanier(produit: Produit): void {

    console.info('Produit sélectionné pour le panier :', produit);
  }
}