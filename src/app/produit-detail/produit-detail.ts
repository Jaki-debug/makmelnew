import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';

import { ProduitsService } from '../services/produit';
import { CategoriesService } from '../services/categories';
import { FilesService } from '../services/files';

import { Categorie } from '../models/categorie';

@Component({
  selector: 'app-produit-detail',
  standalone: false,
  templateUrl: './produit-detail.html',
  styleUrls: ['./produit-detail.css'],
})
export class ProduitDetail implements OnInit {

  // API LOCALE UNIQUEMENT
  private readonly apiUrl = 'http://localhost:3000/api/v1';

  produit: any = null;

  produitActuel: any = null;

  variantes: any[] = [];

  images: any[] = [];

  categories: Categorie[] = [];

  chargement = false;

  chargementImages = false;

  chargementCategories = false;

  erreur = '';

  erreurImages = '';

  erreurCategories = '';

  produitId!: string;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private produitsService: ProduitsService,
    private categoriesService: CategoriesService,
    private filesService: FilesService,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.produitId = this.route.snapshot.paramMap.get('id') || '';

    if (!this.produitId) {
      this.erreur = 'Identifiant du produit introuvable.';
      this.cdr.detectChanges();
      return;
    }

    this.chargerCategories();
    this.chargerProduit();
  }

  /**
   * Retourner l'adresse de l'API locale.
   */
  private getApiBaseUrl(): string {
    return 'http://localhost:3000';
  }

  /**
   * Construire l'URL locale d'un fichier.
   */
  private getFileUrl(fileId: string): string {
    return `${this.getApiBaseUrl()}/api/v1/files/${fileId}`;
  }

  /**
   * Convertir les anciennes URL de production en URL locales.
   */
  private normaliserUrlImage(url: string): string {
    if (!url) {
      return '';
    }

    const baseUrl = this.getApiBaseUrl();

    // Chemin API relatif.
    if (url.startsWith('/api/v1/')) {
      return `${baseUrl}${url}`;
    }

    try {
      const parsedUrl = new URL(url);

      if (
        parsedUrl.hostname === 'api.commecheznous.fr' ||
        parsedUrl.hostname === 'localhost' ||
        parsedUrl.hostname === '127.0.0.1'
      ) {
        return `${baseUrl}${parsedUrl.pathname}${parsedUrl.search}`;
      }
    } catch {
      // Conserver les chemins relatifs classiques.
    }

    return url;
  }

  /**
   * Charger les catégories.
   */
  chargerCategories(): void {
    this.chargementCategories = true;
    this.erreurCategories = '';

    this.categoriesService.getCategories(1, 100, '', true).subscribe({
      next: (response: any) => {
        console.log('Réponse catégories détail produit :', response);

        const data = response?.data;

        let liste: Categorie[] = [];

        if (Array.isArray(data)) {
          liste = data;
        } else if (Array.isArray(data?.items)) {
          liste = data.items;
        } else if (Array.isArray(data?.categories)) {
          liste = data.categories;
        } else if (Array.isArray(data?.data)) {
          liste = data.data;
        } else if (Array.isArray(response?.items)) {
          liste = response.items;
        } else if (Array.isArray(response?.categories)) {
          liste = response.categories;
        }

        this.categories = liste;

        console.log('Catégories chargées :', this.categories);
        console.log('Nombre de catégories :', this.categories.length);

        this.categories.forEach((categorie: Categorie) => {
          console.log(
            'CATÉGORIE :',
            categorie.name,
            '| ID :',
            categorie.id,
            '| parentId :',
            categorie.parentId,
          );
        });

        this.chargementCategories = false;
        this.cdr.detectChanges();
      },

      error: (error: any) => {
        console.error('Erreur chargement catégories détail :', error);

        this.categories = [];
        this.chargementCategories = false;

        this.erreurCategories =
          error?.error?.message ||
          error?.message ||
          'Impossible de charger les catégories.';

        this.cdr.detectChanges();
      },
    });
  }

  /**
   * Charger les informations du produit.
   */
  chargerProduit(): void {
    this.chargement = true;
    this.erreur = '';
    this.produit = null;
    this.produitActuel = null;
    this.variantes = [];
    this.images = [];
    this.erreurImages = '';

    this.cdr.detectChanges();

    this.produitsService.getProduit(this.produitId).subscribe({
      next: (response: any) => {
        console.log('Réponse produit détail :', response);

        if (response?.success === false) {
          this.erreur =
            response?.message || 'Impossible de charger le produit.';

          this.chargement = false;
          this.cdr.detectChanges();
          return;
        }

        const produitData =
          response?.data?.product ||
          response?.data?.produit ||
          response?.data ||
          response?.product ||
          response?.produit ||
          null;

        if (!produitData) {
          this.erreur = 'Produit introuvable.';
          this.chargement = false;
          this.cdr.detectChanges();
          return;
        }

        this.produit = produitData;
        this.produitActuel = produitData;

        console.log('PRODUIT ACTUEL :', this.produitActuel);
        console.log('CATEGORY ID PRODUIT :', this.produitActuel?.categoryId);

        this.variantes = Array.isArray(produitData.variants)
          ? produitData.variants
          : Array.isArray(produitData.variante)
            ? produitData.variante
            : Array.isArray(produitData.variantes)
              ? produitData.variantes
              : [];

        const imagesProduit =
          produitData.images ||
          produitData.productImages ||
          produitData.imagesProduit ||
          [];

        this.chargement = false;

        if (Array.isArray(imagesProduit) && imagesProduit.length > 0) {
          this.construireImages(imagesProduit);
        }

        this.cdr.detectChanges();

        if (!Array.isArray(imagesProduit) || imagesProduit.length === 0) {
          this.chargerImagesProduit(this.produitId);
        }
      },

      error: (error: any) => {
        console.error('Erreur chargement produit :', error);

        this.erreur =
          error?.error?.message ||
          error?.message ||
          'Une erreur est survenue lors du chargement du produit.';

        this.chargement = false;
        this.cdr.detectChanges();
      },
    });
  }

  /**
   * Charger les images depuis l'API locale.
   */
  chargerImagesProduit(productId: string): void {
    this.chargementImages = true;
    this.erreurImages = '';

    this.cdr.detectChanges();

    this.http
      .get<any>(
        `${this.apiUrl}/admin/products/${productId}/images`,
        {
          withCredentials: true,
        },
      )
      .subscribe({
        next: (response: any) => {
          console.log('Réponse images produit :', response);

          const images =
            response?.data?.images ||
            response?.data?.productImages ||
            response?.data ||
            response?.images ||
            response?.productImages ||
            [];

          if (Array.isArray(images) && images.length > 0) {
            this.construireImages(images);
          } else {
            this.images = [];
          }

          this.chargementImages = false;
          this.cdr.detectChanges();
        },

        error: (error: any) => {
          console.error('Erreur chargement images :', error);

          this.images = [];

          this.erreurImages =
            error?.error?.message ||
            error?.message ||
            'Impossible de charger les images du produit.';

          this.chargementImages = false;
          this.cdr.detectChanges();
        },
      });
  }

  /**
   * Construire la liste des images du produit.
   */
  construireImages(imagesProduit: any[]): void {
    if (!Array.isArray(imagesProduit)) {
      this.images = [];
      return;
    }

    this.images = imagesProduit
      .map((image: any) => {
        const fileId =
          image?.fileId ||
          image?.file?.id ||
          image?.file?.fileId ||
          image?.fichierId ||
          image?.fichier?.id ||
          image?.fichier?.fileId ||
          null;

        let url =
          image?.url ||
          image?.fileUrl ||
          image?.file?.url ||
          image?.fichier?.url ||
          image?.imageUrl ||
          null;

        if (url) {
          url = this.normaliserUrlImage(url);
        }

        if (!url && fileId) {
          url = this.getFileUrl(fileId);
        }

        return {
          ...image,
          id: image?.id || image?.imageId || image?.productImageId || null,
          fileId,
          url,
        };
      })
      .filter((image: any) => !!image.url);

    console.log('IMAGES CONSTRUITES :', this.images);

    this.cdr.detectChanges();
  }

  /**
   * Récupérer l'URL d'une image.
   */
  getImageUrl(image: any): string {
    if (!image) {
      return '';
    }

    if (image.url) {
      return this.normaliserUrlImage(image.url);
    }

    const fileId =
      image.fileId ||
      image.file?.id ||
      image.file?.fileId ||
      image.fichierId ||
      image.fichier?.id ||
      image.fichier?.fileId;

    if (fileId) {
      return this.getFileUrl(fileId);
    }

    return '';
  }

  /**
   * Récupérer l'image principale.
   */
  getImagePrincipale(): string {
    if (this.images && this.images.length > 0) {
      return this.getImageUrl(this.images[0]);
    }

    return '';
  }

  /**
   * Récupérer l'identifiant de catégorie.
   */
  getCategoryId(): string {
    if (!this.produitActuel) {
      return '';
    }

    return String(
      this.produitActuel.categoryId ||
      this.produitActuel.categorieId ||
      this.produitActuel.category?.id ||
      this.produitActuel.categorie?.id ||
      '',
    )
      .trim()
      .toLowerCase();
  }

  /**
   * Récupérer la catégorie du produit.
   */
  getCategorieProduit(): Categorie | null {
    const categoryId = this.getCategoryId();

    if (!categoryId) {
      return null;
    }

    const categorie = this.categories.find((item: Categorie) => {
      return String(item?.id ?? '').trim().toLowerCase() === categoryId;
    });

    return categorie || null;
  }

  /**
   * Nom de la catégorie.
   */
  getNomCategorie(): string {
    const categorie = this.getCategorieProduit();

    if (categorie?.name) {
      return categorie.name;
    }

    if (this.produitActuel?.category?.name) {
      return this.produitActuel.category.name;
    }

    if (this.produitActuel?.categorie?.name) {
      return this.produitActuel.categorie.name;
    }

    if (this.produitActuel?.categoryName) {
      return this.produitActuel.categoryName;
    }

    return 'Non renseignée';
  }

  /**
   * Récupérer la sous-catégorie.
   */
  getSousCategorie(): Categorie | null {
    const categorie = this.getCategorieProduit();

    if (!categorie) {
      return null;
    }

    if (categorie.parentId) {
      return categorie;
    }

    return null;
  }

  getNomSousCategorie(): string {
    const categorie = this.getSousCategorie();

    if (categorie?.name) {
      return categorie.name;
    }

    return 'Non renseignée';
  }

  /**
   * Récupérer la catégorie principale.
   */
  getCategoriePrincipale(): Categorie | null {
    const categorie = this.getCategorieProduit();

    if (!categorie) {
      return null;
    }

    if (!categorie.parentId) {
      return categorie;
    }

    const categoriePrincipale = this.categories.find((item: Categorie) => {
      return (
        String(item?.id ?? '').trim().toLowerCase() ===
        String(categorie.parentId).trim().toLowerCase()
      );
    });

    return categoriePrincipale || null;
  }

  getNomCategoriePrincipale(): string {
    const categoriePrincipale = this.getCategoriePrincipale();

    if (categoriePrincipale?.name) {
      return categoriePrincipale.name;
    }

    return 'Non renseignée';
  }

  getCategorieEtSousCategorie(): string {
    const categorie = this.getCategorieProduit();

    if (!categorie) {
      return 'Non renseignée';
    }

    if (!categorie.parentId) {
      return categorie.name;
    }

    const categoriePrincipale = this.getCategoriePrincipale();

    if (categoriePrincipale?.name) {
      return categoriePrincipale.name + ' / ' + categorie.name;
    }

    return categorie.name;
  }

  /**
   * Statut du produit.
   */
  getStatutProduit(): string {
    if (!this.produitActuel) {
      return 'Non défini';
    }

    if (
      this.produitActuel.isArchived === true ||
      this.produitActuel.archived === true
    ) {
      return 'Archivé';
    }

    if (this.produitActuel.status) {
      return this.produitActuel.status;
    }

    if (this.produitActuel.statut) {
      return this.produitActuel.statut;
    }

    return 'Actif';
  }

  estArchive(): boolean {
    if (!this.produitActuel) {
      return false;
    }

    return (
      this.produitActuel.isArchived === true ||
      this.produitActuel.archived === true
    );
  }

  /**
   * Retourner à la liste des produits.
   */
  retournerProduits(): void {
    this.router.navigate(['/admin/produits']);
  }

  /**
   * Modifier le produit.
   */
  modifierProduit(): void {
    if (!this.produitId) {
      return;
    }

    this.router.navigate(['/admin/produits/modifier', this.produitId]);
  }

  /**
   * Supprimer le produit.
   */
  supprimerProduit(): void {
    if (!this.produitId) {
      return;
    }

    const confirmation = confirm(
      'Êtes-vous sûr de vouloir supprimer ce produit ?'
    );

    if (!confirmation) {
      return;
    }

    this.produitsService.deleteProduit(this.produitId).subscribe({
      next: (response: any) => {
        console.log('Produit supprimé :', response);
        this.router.navigate(['/admin/produits']);
      },

      error: (error: any) => {
        console.error('Erreur suppression produit :', error);

        this.erreur =
          error?.error?.message ||
          error?.message ||
          'Impossible de supprimer le produit.';

        this.cdr.detectChanges();
      },
    });
  }

  /**
   * Recharger le produit et les catégories.
   */
  recharger(): void {
    if (this.produitId) {
      this.chargerCategories();
      this.chargerProduit();
    }
  }
}