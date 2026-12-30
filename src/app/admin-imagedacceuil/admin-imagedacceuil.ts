
import {
  ChangeDetectorRef,
  Component,
  OnInit,
  OnDestroy
} from '@angular/core';

import { AdminImagedacceuilService } from '../services/admin-imagedacceuil';
import { FilesService } from '../services/files';

import Swal from 'sweetalert2';

import { finalize } from 'rxjs/operators';

interface ImageAccueil {
  id: string;
  fileId?: string;
  imageId?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  imageUrl?: string;
  url?: string;
  isActive: boolean;
  sortOrder?: number;
  file?: any;
  image?: any;
}

@Component({
  selector: 'app-admin-imagedacceuil',
  standalone: false,
  templateUrl: './admin-imagedacceuil.html',
  styleUrls: ['./admin-imagedacceuil.css']
})
export class AdminImagedacceuil implements OnInit, OnDestroy {

  // ==========================================
  // DONNÉES
  // ==========================================

  images: ImageAccueil[] = [];

  imageSelectionnee: File | null = null;

  urlApercu: string | null = null;

  fileIdTeleverse: string | null = null;

  // ==========================================
  // ÉTATS
  // ==========================================

  chargement = false;

  envoiEnCours = false;

  messageSucces = '';

  messageErreur = '';

  // ==========================================
  // CONSTRUCTEUR
  // ==========================================

  constructor(
    private adminImageService: AdminImagedacceuilService,
    private filesService: FilesService,
    private cdr: ChangeDetectorRef
  ) {}

  // ==========================================
  // INITIALISATION
  // ==========================================

  ngOnInit(): void {
    this.chargerImages();
  }

  ngOnDestroy(): void {
    this.libererApercu();
  }

  // ==========================================
  // EXTRAIRE LA LISTE DES IMAGES
  // ==========================================

  private extraireListe(response: any): any[] {

    const candidats = [
      response?.data?.items,
      response?.data?.slides,
      response?.data?.heroSlides,
      response?.data?.data,
      response?.data,
      response?.items,
      response?.slides,
      response?.heroSlides,
      response?.items?.data,
      response
    ];

    return candidats.find(
      (element: any) => Array.isArray(element)
    ) || [];

  }

  // ==========================================
  // NORMALISER UNE IMAGE
  // ==========================================

  private normaliserImage(image: any): ImageAccueil {

    return {
      ...image,

      fileId:
        image?.fileId ||
        image?.imageId ||
        image?.file?.id ||
        image?.image?.id ||
        undefined,

      imageUrl:
        image?.imageUrl ||
        image?.url ||
        image?.file?.url ||
        image?.image?.url ||
        undefined,

      isActive: image?.isActive === true
    };

  }

  // ==========================================
  // CHARGER LES IMAGES
  // ==========================================

  chargerImages(): void {

    this.chargement = true;

    this.messageErreur = '';

    this.adminImageService.getImages()
      .pipe(
        finalize(() => {
          this.chargement = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({

        next: (response: any) => {

          console.log(
            'RÉPONSE API IMAGES ACCUEIL :',
            response
          );

          const liste = this.extraireListe(response);

          this.images = liste.map(
            (image: any) => this.normaliserImage(image)
          );

          console.log(
            'IMAGES ACCUEIL CHARGÉES :',
            this.images
          );

        },

        error: (error: any) => {

          console.error(
            'ERREUR CHARGEMENT IMAGES :',
            error
          );

          console.error(
            'RÉPONSE BACKEND :',
            JSON.stringify(error?.error, null, 2)
          );

          this.messageErreur =
            error?.error?.error?.message ||
            error?.error?.message ||
            'Impossible de charger les images.';

          Swal.fire({
            icon: 'error',
            title: 'Erreur de chargement',
            text: this.messageErreur,
            confirmButtonColor: '#172b4d'
          });

        }

      });

  }

  // ==========================================
  // SÉLECTIONNER UNE IMAGE
  // ==========================================

  selectionnerImage(event: Event): void {

    const input = event.target as HTMLInputElement;

    if (!input.files || input.files.length === 0) {
      return;
    }

    const fichier = input.files[0];

    const formatsAutorises = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif'
    ];

    if (!formatsAutorises.includes(fichier.type)) {

      Swal.fire({
        icon: 'warning',
        title: 'Format non accepté',
        text: 'Utilisez uniquement JPG, PNG, WEBP ou GIF.',
        confirmButtonColor: '#172b4d'
      });

      input.value = '';

      return;
    }

    if (fichier.size > 5 * 1024 * 1024) {

      Swal.fire({
        icon: 'warning',
        title: 'Image trop volumineuse',
        text: 'La taille maximale autorisée est de 5 Mo.',
        confirmButtonColor: '#172b4d'
      });

      input.value = '';

      return;
    }

    this.libererApercu();

    this.imageSelectionnee = fichier;

    this.urlApercu = URL.createObjectURL(fichier);

    this.fileIdTeleverse = null;

    this.messageErreur = '';

    this.messageSucces = '';

    input.value = '';

    this.cdr.detectChanges();

  }

  // ==========================================
  // LIBÉRER L'APERÇU
  // ==========================================

  private libererApercu(): void {

    if (this.urlApercu) {

      URL.revokeObjectURL(this.urlApercu);

      this.urlApercu = null;

    }

  }

  // ==========================================
  // EXTRAIRE LE FILE ID
  // ==========================================

  private extraireFileId(response: any): string | null {

    return (
      response?.data?.id ||
      response?.data?.fileId ||
      response?.data?.file?.id ||
      response?.id ||
      response?.fileId ||
      null
    );

  }

  // ==========================================
  // TÉLÉVERSER PUIS ENREGISTRER
  // ==========================================

  envoyerImage(): void {

    this.messageErreur = '';

    this.messageSucces = '';

    if (!this.imageSelectionnee) {

      Swal.fire({
        icon: 'warning',
        title: 'Aucune image sélectionnée',
        text: 'Veuillez choisir une image avant de continuer.',
        confirmButtonColor: '#172b4d'
      });

      return;
    }

    if (this.envoiEnCours) {
      return;
    }

    this.envoiEnCours = true;

    const fichier = this.imageSelectionnee;

    console.log(
      'IMAGE À TÉLÉVERSER :',
      fichier
    );

    // ==========================================
    // ÉTAPE 1 : TÉLÉVERSER LE FICHIER
    // ==========================================

    this.filesService.upload(
      fichier,
      'PRODUCT_IMAGE'
    ).subscribe({

      next: (response: any) => {

        console.log(
          'RÉPONSE UPLOAD IMAGE :',
          response
        );

        const fileId = this.extraireFileId(response);

        if (!fileId) {

          this.envoiEnCours = false;

          this.messageErreur =
            'Le serveur n’a retourné aucun identifiant de fichier.';

          this.cdr.detectChanges();

          Swal.fire({
            icon: 'error',
            title: 'Téléversement incomplet',
            text: this.messageErreur,
            confirmButtonColor: '#172b4d'
          });

          return;
        }

        this.fileIdTeleverse = fileId;

        console.log(
          'FILE ID IMAGE ACCUEIL :',
          fileId
        );

        // ==========================================
        // ÉTAPE 2 : CRÉER L'IMAGE D'ACCUEIL
        // IMPORTANT : LE BACKEND ATTEND imageId
        // ==========================================

        const donneesImage = {
          imageId: fileId,
          isActive: true,
          sortOrder: this.images.length
        };

        console.log(
          'DONNÉES ENVOYÉES POUR ENREGISTREMENT :',
          JSON.stringify(donneesImage, null, 2)
        );

        this.adminImageService
          .ajouterImage(donneesImage)
          .pipe(
            finalize(() => {
              this.envoiEnCours = false;
              this.cdr.detectChanges();
            })
          )
          .subscribe({

            next: (reponseEnregistrement: any) => {

              console.log(
                'IMAGE ACCUEIL ENREGISTRÉE :',
                reponseEnregistrement
              );

              this.imageSelectionnee = null;

              this.fileIdTeleverse = null;

              this.libererApercu();

              this.messageSucces =
                'Image enregistrée avec succès.';

              // ==========================================
              // ÉTAPE 3 : RECHARGER LA LISTE
              // ==========================================

              this.chargerImages();

              Swal.fire({
                icon: 'success',
                title: 'Image enregistrée !',
                text: 'Votre image a été ajoutée à la gestion des images d’accueil.',
                confirmButtonText: 'OK',
                confirmButtonColor: '#172b4d'
              });

            },

            // ==========================================
            // ERREUR ENREGISTREMENT : DÉTAIL DTO
            // ==========================================

            error: (error: any) => {

              console.error(
                'ERREUR ENREGISTREMENT IMAGE ACCUEIL :',
                error
              );

              console.error(
                'RÉPONSE BACKEND COMPLÈTE :',
                JSON.stringify(error?.error, null, 2)
              );

              console.error(
                'DÉTAILS VALIDATION DTO :',
                JSON.stringify(
                  error?.error?.error?.details,
                  null,
                  2
                )
              );

              this.messageErreur =
                error?.error?.error?.message ||
                error?.error?.message ||
                'Le fichier est téléversé, mais son enregistrement dans les images d’accueil a échoué.';

              Swal.fire({
                icon: 'error',
                title: 'Enregistrement impossible',
                text: this.messageErreur,
                confirmButtonText: 'Fermer',
                confirmButtonColor: '#172b4d'
              });

            }

          });

      },

      // ==========================================
      // ERREUR TÉLÉVERSEMENT
      // ==========================================

      error: (error: any) => {

        console.error(
          'ERREUR UPLOAD IMAGE :',
          error
        );

        console.error(
          'RÉPONSE BACKEND UPLOAD :',
          JSON.stringify(error?.error, null, 2)
        );

        this.envoiEnCours = false;

        this.messageErreur =
          error?.error?.error?.message ||
          error?.error?.message ||
          error?.message ||
          'Erreur lors du téléversement de l’image.';

        this.cdr.detectChanges();

        Swal.fire({
          icon: 'error',
          title: 'Échec du téléversement',
          text: this.messageErreur,
          confirmButtonColor: '#172b4d'
        });

      }

    });

  }

  // ==========================================
  // CONSTRUIRE L'URL IMAGE
  // ==========================================

  obtenirUrlImage(image: any): string {

    const imageParDefaut =
      'assets/images/products/product-default.jpg';

    if (!image) {
      return imageParDefaut;
    }

    if (image.imageUrl) {
      return image.imageUrl;
    }

    if (image.url) {
      return image.url;
    }

    if (image.file?.url) {
      return image.file.url;
    }

    if (image.image?.url) {
      return image.image.url;
    }

    const fileId =
      image.fileId ||
      image.imageId ||
      image.file?.id ||
      image.image?.id;

    if (fileId) {
      return this.adminImageService.getImageUrl(fileId);
    }

    return imageParDefaut;

  }

  // ==========================================
  // ACTIVER / DÉSACTIVER
  // ==========================================

  changerStatut(image: ImageAccueil): void {

    if (!image?.id) {
      return;
    }

    const nouveauStatut = !image.isActive;

    Swal.fire({
      icon: 'question',
      title: nouveauStatut
        ? 'Activer cette image ?'
        : 'Désactiver cette image ?',
      text: nouveauStatut
        ? 'Cette image pourra être affichée sur la page d’accueil.'
        : 'Cette image ne sera plus affichée.',
      showCancelButton: true,
      confirmButtonText: 'Confirmer',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#172b4d',
      cancelButtonColor: '#6b7280',
      reverseButtons: true
    }).then(result => {

      if (!result.isConfirmed) {
        return;
      }

      this.adminImageService
        .modifierImage(image.id, {
          isActive: nouveauStatut
        })
        .subscribe({

          next: () => {

            image.isActive = nouveauStatut;

            this.cdr.detectChanges();

            Swal.fire({
              icon: 'success',
              title: 'Statut modifié',
              text: 'Le statut de cette image a été modifié.',
              confirmButtonColor: '#172b4d'
            });

          },

          error: (error: any) => {

            console.error(
              'ERREUR MODIFICATION STATUT :',
              error
            );

            console.error(
              'DÉTAILS BACKEND :',
              JSON.stringify(error?.error, null, 2)
            );

            Swal.fire({
              icon: 'error',
              title: 'Modification impossible',
              text:
                error?.error?.error?.message ||
                error?.error?.message ||
                'Impossible de modifier le statut.',
              confirmButtonColor: '#172b4d'
            });

          }

        });

    });

  }

  // ==========================================
  // SUPPRIMER UNE IMAGE
  // ==========================================

  supprimerImage(image: ImageAccueil): void {

    if (!image?.id) {
      return;
    }

    Swal.fire({
      icon: 'warning',
      title: 'Supprimer cette image ?',
      text: 'Cette action est irréversible.',
      showCancelButton: true,
      confirmButtonText: 'Oui, supprimer',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      reverseButtons: true,
      allowOutsideClick: false
    }).then(result => {

      if (!result.isConfirmed) {
        return;
      }

      this.adminImageService
        .supprimerImage(image.id)
        .subscribe({

          next: () => {

            this.images = this.images.filter(
              item => item.id !== image.id
            );

            this.cdr.detectChanges();

            Swal.fire({
              icon: 'success',
              title: 'Image supprimée',
              text: 'L’image a été supprimée avec succès.',
              confirmButtonColor: '#172b4d'
            });

          },

          error: (error: any) => {

            console.error(
              'ERREUR SUPPRESSION IMAGE :',
              error
            );

            console.error(
              'DÉTAILS BACKEND :',
              JSON.stringify(error?.error, null, 2)
            );

            Swal.fire({
              icon: 'error',
              title: 'Suppression impossible',
              text:
                error?.error?.error?.message ||
                error?.error?.message ||
                'Impossible de supprimer cette image.',
              confirmButtonColor: '#172b4d'
            });

          }

        });

    });

  }

}
