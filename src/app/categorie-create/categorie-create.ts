
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { CategoriesService } from '../services/categories';
import { CategorieRequest } from '../models/categorie';
import { FilesService } from '../services/files';

import Swal from 'sweetalert2';

interface CaracteristiqueForm {
  name: string;
  type: 'TEXT' | 'NUMBER' | 'SELECT' | 'CHECKBOX';
  optionsText: string;
  isActive: boolean;
  required: boolean;
  useAsFilter: boolean;
}

@Component({
  selector: 'app-categorie-create',
  standalone: false,
  templateUrl: './categorie-create.html',
  styleUrl: './categorie-create.css'
})
export class CategorieCreate implements OnInit, OnDestroy {

  categorie: CategorieRequest = {
    name: '',
    parentId: null,
    description: '',
    imageId: null,
    sortOrder: 0,
    isActive: true
  };

  // Configuration des caractéristiques
  configurationActive = false;
  caracteristiques: CaracteristiqueForm[] = [];

  imageSelectionnee: File | null = null;
  imagePreview: string | null = null;

  chargement = false;
  uploadEnCours = false;

  erreur = '';
  succes = '';

  private imagePreviewUrl: string | null = null;

  constructor(
    private categoriesService: CategoriesService,
    private filesService: FilesService,
    private router: Router
  ) {}

  ngOnInit(): void {}

  // AJOUTER UNE CARACTERISTIQUE
  ajouterCaracteristique(): void {
    this.caracteristiques.push({
      name: '',
      type: 'TEXT',
      optionsText: '',
      isActive: true,
      required: false,
      useAsFilter: false
    });
  }

  // SUPPRIMER UNE CARACTERISTIQUE
  supprimerCaracteristique(index: number): void {
    this.caracteristiques.splice(index, 1);
  }

  // PREPARER LES CARACTERISTIQUES POUR L'API
  private preparerCaracteristiques(): any[] {
    return this.caracteristiques
      .filter(champ => champ.name.trim() !== '')
      .map(champ => ({
        name: champ.name.trim(),
        type: champ.type,

        options: champ.type === 'SELECT'
          ? champ.optionsText
              .split(',')
              .map(option => option.trim())
              .filter(option => option !== '')
          : [],

        isActive: champ.isActive,
        required: champ.required,
        useAsFilter: champ.useAsFilter
      }));
  }

  // SELECTIONNER UNE IMAGE
  selectionnerImage(event: Event): void {

    const input = event.target as HTMLInputElement;

    if (!input.files || input.files.length === 0) {
      return;
    }

    const fichier = input.files[0];

    const formatsAcceptes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif'
    ];

    if (!formatsAcceptes.includes(fichier.type)) {

      this.erreur =
        'Format non accepté. Utilisez JPG, PNG, WEBP ou GIF.';

      input.value = '';
      this.imageSelectionnee = null;
      this.supprimerPreview();

      return;
    }

    const tailleMaximale = 20 * 1024 * 1024;

    if (fichier.size > tailleMaximale) {

      this.erreur =
        'L’image ne doit pas dépasser 20 Mo.';

      input.value = '';
      this.imageSelectionnee = null;
      this.supprimerPreview();

      return;
    }

    this.erreur = '';
    this.categorie.imageId = null;
    this.imageSelectionnee = fichier;

    this.supprimerPreview();

    this.imagePreviewUrl = URL.createObjectURL(fichier);
    this.imagePreview = this.imagePreviewUrl;
  }

  // SUPPRIMER UNE IMAGE
  supprimerImage(): void {

    this.imageSelectionnee = null;
    this.categorie.imageId = null;

    this.supprimerPreview();
  }

  // SUPPRIMER L'APERÇU
  private supprimerPreview(): void {

    if (this.imagePreviewUrl) {
      URL.revokeObjectURL(this.imagePreviewUrl);
      this.imagePreviewUrl = null;
    }

    this.imagePreview = null;
  }

  // UPLOAD IMAGE
  private uploaderImage(): Promise<string | null> {

    if (!this.imageSelectionnee) {
      return Promise.resolve(null);
    }

    this.uploadEnCours = true;

    return new Promise((resolve, reject) => {

      this.filesService
        .upload(
          this.imageSelectionnee!,
          'CATEGORY_IMAGE'
        )
        .subscribe({

          next: (response) => {

            this.uploadEnCours = false;

            console.log(
              'Réponse upload image catégorie :',
              response
            );

            const imageId = response?.data?.id;

            if (!imageId) {

              reject(
                new Error(
                  'L’upload a réussi, mais aucun identifiant de fichier n’a été retourné.'
                )
              );

              return;
            }

            resolve(imageId);
          },

          error: (error) => {

            this.uploadEnCours = false;

            console.error(
              'Erreur upload image catégorie :',
              error
            );

            reject(error);
          }
        });
    });
  }

  // ENREGISTRER LES CARACTERISTIQUES DANS LA BASE DE DONNEES
  private enregistrerCaracteristiques(categorieId: string): Promise<void> {

    if (!this.configurationActive) {
      return Promise.resolve();
    }

    const caracteristiques = this.preparerCaracteristiques();

    if (caracteristiques.length === 0) {
      return Promise.resolve();
    }

    const requetes = caracteristiques.map(caracteristique =>
      this.categoriesService.addAttribute(
        categorieId,
        caracteristique
      )
    );

    return new Promise((resolve, reject) => {

      forkJoin(requetes).subscribe({

        next: (responses) => {

          console.log(
            'Caractéristiques enregistrées dans la base de données :',
            responses
          );

          resolve();
        },

        error: (error) => {

          console.error(
            'Erreur enregistrement des caractéristiques :',
            error
          );

          reject(error);
        }
      });
    });
  }

  // CREER UNE CATEGORIE
  async creerCategorie(): Promise<void> {

    this.erreur = '';
    this.succes = '';

    if (!this.categorie.name?.trim()) {

      this.erreur =
        'Le nom de la catégorie est requis.';

      return;
    }

    if (this.chargement || this.uploadEnCours) {
      return;
    }

    // VERIFIER LES CARACTERISTIQUES
    if (this.configurationActive) {

      const champInvalide = this.caracteristiques.some(
        champ => !champ.name.trim()
      );

      if (champInvalide) {

        this.erreur =
          'Veuillez renseigner le nom de chaque caractéristique.';

        return;
      }

      const listeInvalide = this.caracteristiques.some(
        champ =>
          champ.isActive &&
          champ.type === 'SELECT' &&
          champ.optionsText
            .split(',')
            .every(option => option.trim() === '')
      );

      if (listeInvalide) {

        this.erreur =
          'Veuillez renseigner les options des listes déroulantes.';

        return;
      }
    }

    this.chargement = true;

    try {

      let imageId: string | null =
        this.categorie.imageId || null;

      if (this.imageSelectionnee) {
        imageId = await this.uploaderImage();
      }

      const data: CategorieRequest = {

        name: this.categorie.name.trim(),

        parentId: this.categorie.parentId || null,

        description:
          this.categorie.description?.trim() || '',

        imageId: imageId,

        sortOrder: this.categorie.sortOrder ?? 0,

        isActive: this.categorie.isActive ?? true
      };

      console.log(
        'Données création catégorie :',
        data
      );

      this.categoriesService
        .createCategorie(data)
        .subscribe({

          next: async (response) => {

            console.log(
              'Catégorie principale créée :',
              response
            );

            const categorieId = response?.data?.id;

            // ENREGISTRER LES CARACTERISTIQUES VIA L'API
            if (this.configurationActive && categorieId) {

              try {

                await this.enregistrerCaracteristiques(
                  categorieId
                );

              } catch (error: any) {

                console.error(
                  'Erreur enregistrement caractéristiques :',
                  error
                );

                this.chargement = false;

                const message =
                  error?.error?.error?.message ||
                  error?.error?.message ||
                  'Impossible d’enregistrer les caractéristiques dans la base de données.';

                Swal.fire({
                  icon: 'warning',
                  title: 'Catégorie créée',
                  text:
                    'La catégorie a été créée, mais certaines caractéristiques n’ont pas pu être enregistrées. ' +
                    message,
                  confirmButtonText: 'Voir les catégories'
                }).then(() => {
                  this.router.navigate(['/categories']);
                });

                return;
              }

            } else if (this.configurationActive && !categorieId) {

              console.warn(
                'Identifiant de catégorie absent : caractéristiques non enregistrées.'
              );

              this.chargement = false;

              Swal.fire({
                icon: 'warning',
                title: 'Catégorie créée',
                text:
                  'La catégorie a été créée, mais son identifiant est absent. Les caractéristiques n’ont pas été enregistrées.',
                confirmButtonText: 'Voir les catégories'
              }).then(() => {
                this.router.navigate(['/categories']);
              });

              return;
            }

            this.chargement = false;

            this.succes =
              'Catégorie créée avec succès.';

            Swal.fire({

              icon: 'success',

              title: 'Catégorie créée avec succès',

              text:
                'La catégorie et ses caractéristiques ont été enregistrées avec succès.',

              confirmButtonText: 'Voir les catégories',

              confirmButtonColor: '#111827',

              allowOutsideClick: false,

              allowEscapeKey: false

            }).then((result) => {

              if (result.isConfirmed) {
                this.router.navigate(['/categories']);
              }

            });
          },

          error: (error) => {

            this.chargement = false;

            console.error(
              'Erreur création catégorie principale :',
              error
            );

            this.erreur =
              error?.error?.error?.message ||
              error?.error?.message ||
              'Une erreur est survenue lors de la création de la catégorie.';
          }
        });

    } catch (error: any) {

      this.chargement = false;

      console.error(
        'Erreur upload image catégorie :',
        error
      );

      this.erreur =
        error?.error?.error?.message ||
        error?.error?.message ||
        error?.message ||
        'Une erreur est survenue lors de l’envoi de l’image.';
    }
  }

  // ANNULER
  annuler(): void {
    this.router.navigate(['/categories']);
  }

  // DETRUIRE LE COMPOSANT
  ngOnDestroy(): void {
    this.supprimerPreview();
  }

}
