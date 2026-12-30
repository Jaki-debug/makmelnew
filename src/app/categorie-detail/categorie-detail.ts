
import {
  ChangeDetectorRef,
  Component,
  OnInit
} from '@angular/core';

import {
  ActivatedRoute,
  Router
} from '@angular/router';

import { CategoriesService } from '../services/categories';
import { Categorie } from '../models/categorie';

interface CaracteristiqueCategorie {
  id: string;
  categoryId?: string;
  name: string;
  type: 'TEXT' | 'NUMBER' | 'SELECT' | 'CHECKBOX';
  options: string[] | null;
  isActive: boolean;
  required: boolean;
  useAsFilter: boolean;
}

@Component({
  selector: 'app-categorie-detail',
  standalone: false,
  templateUrl: './categorie-detail.html',
  styleUrl: './categorie-detail.css'
})
export class CategorieDetail implements OnInit {

  categorie: Categorie | null = null;

  sousCategories: Categorie[] = [];

  caracteristiques: CaracteristiqueCategorie[] = [];

  chargement = false;

  chargementSousCategories = false;

  chargementCaracteristiques = false;

  erreur = '';

  erreurSousCategories = '';

  erreurCaracteristiques = '';

  constructor(
    private categoriesService: CategoriesService,
    private route: ActivatedRoute,
    private router: Router,
    private changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.chargerCategorie();
  }

  /**
   * Charger la catégorie principale.
   */
  chargerCategorie(): void {

    const id = this.route.snapshot.paramMap.get('id');

    console.log('ID CATÉGORIE À AFFICHER :', id);

    if (!id) {
      this.erreur = 'Identifiant de catégorie introuvable.';
      this.changeDetectorRef.detectChanges();
      return;
    }

    this.chargement = true;
    this.erreur = '';
    this.categorie = null;
    this.sousCategories = [];
    this.caracteristiques = [];

    this.changeDetectorRef.detectChanges();

    this.categoriesService.getCategorie(id).subscribe({

      next: (response: any) => {

        console.log('DÉTAIL CATÉGORIE :', response);

        if (!response || response.success !== true) {

          this.chargement = false;

          this.erreur =
            response?.message ||
            'Impossible de récupérer la catégorie.';

          this.changeDetectorRef.detectChanges();
          return;
        }

        const categorie = response.data;

        if (!categorie) {

          this.chargement = false;
          this.erreur = 'Catégorie introuvable.';

          this.changeDetectorRef.detectChanges();
          return;
        }

        if (categorie.parentId) {

          this.chargement = false;
          this.categorie = null;

          this.erreur =
            'Cette page est réservée aux catégories principales.';

          this.changeDetectorRef.detectChanges();
          return;
        }

        this.categorie = { ...categorie };

        console.log('CATÉGORIE TROUVÉE :', categorie);
        console.log('IMAGE ID CATÉGORIE :', categorie.imageId);

        this.chargement = false;

        this.changeDetectorRef.detectChanges();

        this.chargerSousCategories(categorie.id);
        this.chargerCaracteristiques(categorie.id);
      },

      error: (error) => {

        this.chargement = false;
        this.categorie = null;
        this.sousCategories = [];
        this.caracteristiques = [];

        console.error('ERREUR CHARGEMENT CATÉGORIE :', error);

        this.erreur =
          error?.error?.error?.message ||
          error?.error?.message ||
          'Impossible de récupérer la catégorie.';

        this.changeDetectorRef.detectChanges();
      }
    });
  }

  /**
   * Charger les sous-catégories.
   */
  chargerSousCategories(parentId: string): void {

    this.chargementSousCategories = true;
    this.erreurSousCategories = '';

    this.categoriesService.getCategories(
      1,
      100,
      '',
      undefined,
      parentId
    ).subscribe({

      next: (response: any) => {

        console.log('RÉPONSE SOUS-CATÉGORIES :', response);

        if (!response || response.success !== true) {

          this.sousCategories = [];
          this.chargementSousCategories = false;

          this.erreurSousCategories =
            response?.message ||
            response?.error?.message ||
            'Impossible de récupérer les sous-catégories.';

          this.changeDetectorRef.detectChanges();
          return;
        }

        const data = response.data;

        let categories: Categorie[] = [];

        if (Array.isArray(data)) {
          categories = data;
        } else if (Array.isArray(data?.items)) {
          categories = data.items;
        } else if (Array.isArray(data?.categories)) {
          categories = data.categories;
        } else if (Array.isArray(data?.data)) {
          categories = data.data;
        }

        this.sousCategories = categories
          .filter((categorie: Categorie) =>
            categorie.parentId === parentId
          )
          .map((categorie: Categorie) => ({
            ...categorie
          }));

        console.log(
          'SOUS-CATÉGORIES TROUVÉES :',
          this.sousCategories
        );

        this.chargementSousCategories = false;
        this.changeDetectorRef.detectChanges();
      },

      error: (error) => {

        this.sousCategories = [];
        this.chargementSousCategories = false;

        console.error('ERREUR SOUS-CATÉGORIES :', error);

        this.erreurSousCategories =
          error?.error?.error?.message ||
          error?.error?.message ||
          'Impossible de récupérer les sous-catégories.';

        this.changeDetectorRef.detectChanges();
      }
    });
  }

  /**
   * Charger les caractéristiques enregistrées en base.
   */
  chargerCaracteristiques(categorieId: string): void {

    this.chargementCaracteristiques = true;
    this.erreurCaracteristiques = '';
    this.caracteristiques = [];

    this.categoriesService
      .getAttributes(categorieId)
      .subscribe({

        next: (response: any) => {

          console.log(
            'RÉPONSE CARACTÉRISTIQUES :',
            response
          );

          if (!response || response.success !== true) {

            this.caracteristiques = [];
            this.chargementCaracteristiques = false;

            this.erreurCaracteristiques =
              response?.message ||
              'Impossible de récupérer les caractéristiques.';

            this.changeDetectorRef.detectChanges();
            return;
          }

          const data = response.data;

          let caracteristiques: any[] = [];

          if (Array.isArray(data)) {
            caracteristiques = data;
          } else if (Array.isArray(data?.items)) {
            caracteristiques = data.items;
          } else if (Array.isArray(data?.attributes)) {
            caracteristiques = data.attributes;
          } else if (Array.isArray(data?.data)) {
            caracteristiques = data.data;
          }

          this.caracteristiques = caracteristiques.map(
            (item: any) => ({
              ...item,
              options: Array.isArray(item.options)
                ? item.options
                : []
            })
          );

          console.log(
            'CARACTÉRISTIQUES TROUVÉES :',
            this.caracteristiques
          );

          this.chargementCaracteristiques = false;
          this.changeDetectorRef.detectChanges();
        },

        error: (error) => {

          this.caracteristiques = [];
          this.chargementCaracteristiques = false;

          console.error(
            'ERREUR CHARGEMENT CARACTÉRISTIQUES :',
            error
          );

          this.erreurCaracteristiques =
            error?.error?.error?.message ||
            error?.error?.message ||
            'Impossible de récupérer les caractéristiques.';

          this.changeDetectorRef.detectChanges();
        }
      });
  }

  /**
   * URL de l'image de la catégorie.
   */
  get imageUrl(): string | null {

    if (!this.categorie?.imageId) {
      return null;
    }

    return '/api/v1/files/' + this.categorie.imageId;
  }

  getImageUrl(imageId: string | null): string | null {

    if (!imageId) {
      return null;
    }

    return '/api/v1/files/' + imageId;
  }

  /**
   * Ajouter une sous-catégorie.
   */
  nouvelleSousCategorie(): void {

    if (!this.categorie) {
      return;
    }

    this.router.navigate(
      ['/categories/sous-categorie/ajouter'],
      {
        queryParams: {
          parentId: this.categorie.id
        }
      }
    );
  }

  voirSousCategorie(id: string): void {

    this.router.navigate([
      '/categories/sous-categorie',
      id
    ]);
  }

  modifier(): void {

    if (!this.categorie) {
      return;
    }

    this.router.navigate([
      '/categories',
      this.categorie.id,
      'modifier'
    ]);
  }

  modifierSousCategorie(id: string): void {

    this.router.navigate([
      '/categories/sous-categorie',
      id,
      'modifier'
    ]);
  }

  retour(): void {
    this.router.navigate(['/categories']);
  }

  get statut(): string {

    if (!this.categorie) {
      return '';
    }

    return this.categorie.isActive
      ? 'Active'
      : 'Inactive';
  }

}
