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

// ==========================================
// INTERFACE IMAGE ACCUEIL
// ==========================================

interface ImageAccueil {
  id: string;
  imageId?: string;
  fileId?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  buttonLabel?: string;
  buttonUrl?: string;
  altText?: string;
  imageUrl?: string;
  url?: string;
  isActive: boolean;
  sortOrder?: number;
  file?: any;
  image?: any;
}

// ==========================================
// INTERFACE FORMULAIRE
// ==========================================

interface FormulaireImage {
  title: string;
  subtitle: string;
  buttonLabel: string;
  buttonUrl: string;
  altText: string;
  sortOrder: number;
  isActive: boolean;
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

  imageId: string | null = null;

  imageEnModification: ImageAccueil | null = null;

  // ==========================================
  // FORMULAIRE
  // ==========================================

  formulaire: FormulaireImage = this.formulaireVide();

  private formulaireVide(): FormulaireImage {
    return {
      title: '',
      subtitle: '',
      buttonLabel: '',
      buttonUrl: '',
      altText: '',
      sortOrder: 0,
      isActive: true
    };
  }

  // ==========================================
  // ÉTATS
  // ==========================================

  chargement = false;

  envoiEnCours = false;

  enregistrementEnCours = false;

  messageSucces = '';

  messageErreur = '';

  // Indique la progression de préparation.
  // La progression réseau réelle nécessite
  // un upload HTTP avec observe: 'events'.
  progressionPreparation = 0;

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

    const identifiantImage =
      image?.imageId ||
      image?.fileId ||
      image?.file?.id ||
      image?.image?.id ||
      '';

    const urlImage =
      image?.imageUrl ||
      image?.url ||
      image?.file?.url ||
      image?.image?.url ||
      '';

    return {
      ...image,

      id: String(image?.id || image?._id || ''),

      imageId: identifiantImage,

      fileId: identifiantImage,

      title: image?.title || '',

      subtitle: image?.subtitle || '',

      description: image?.description || '',

      buttonLabel: image?.buttonLabel || '',

      buttonUrl: image?.buttonUrl || '',

      altText: image?.altText || '',

      imageUrl: urlImage,

      url: urlImage,

      isActive: image?.isActive === true,

      sortOrder: Number(image?.sortOrder ?? 0)
    };

  }

  // ==========================================
  // CHARGER LES IMAGES
  // ==========================================

  chargerImages(): void {

    if (this.chargement) {
      return;
    }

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
    this.imageId = null;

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
  // COMPRESSER L'IMAGE
  // ==========================================

  private compresserImage(fichier: File): Promise<File> {

    return new Promise((resolve, reject) => {

      // Ne pas convertir les GIF :
      // cela pourrait supprimer leur animation.
      if (fichier.type === 'image/gif') {
        resolve(fichier);
        return;
      }

      const url = URL.createObjectURL(fichier);

      const image = new Image();

      image.onload = () => {

        try {

          const largeurMax = 1920;
          const hauteurMax = 1920;

          let largeur = image.naturalWidth;
          let hauteur = image.naturalHeight;

          if (!largeur || !hauteur) {
            URL.revokeObjectURL(url);
            resolve(fichier);
            return;
          }

          // Redimensionnement proportionnel.
          const facteur = Math.min(
            1,
            largeurMax / largeur,
            hauteurMax / hauteur
          );

          largeur = Math.round(largeur * facteur);
          hauteur = Math.round(hauteur * facteur);

          const canvas = document.createElement('canvas');

          canvas.width = largeur;
          canvas.height = hauteur;

          const contexte = canvas.getContext('2d');

          if (!contexte) {
            URL.revokeObjectURL(url);
            resolve(fichier);
            return;
          }

          contexte.drawImage(
            image,
            0,
            0,
            largeur,
            hauteur
          );

          // Conversion en WebP pour réduire le poids.
          canvas.toBlob(
            (blob) => {

              URL.revokeObjectURL(url);

              if (!blob) {
                resolve(fichier);
                return;
              }

              // Ne pas remplacer l'original si le résultat
              // compressé est plus lourd.
              if (blob.size >= fichier.size) {
                resolve(fichier);
                return;
              }

              const nomSansExtension = fichier.name
                .replace(/\.[^/.]+$/, '');

              const fichierCompresse = new File(
                [blob],
                `${nomSansExtension}.webp`,
                {
                  type: 'image/webp',
                  lastModified: Date.now()
                }
              );

              console.log(
                'COMPRESSION IMAGE :',
                {
                  avant: this.formaterTaille(fichier.size),
                  apres: this.formaterTaille(fichierCompresse.size),
                  reduction: Math.round(
                    (1 - fichierCompresse.size / fichier.size) * 100
                  ) + '%'
                }
              );

              resolve(fichierCompresse);

            },
            'image/webp',
            0.82
          );

        } catch (error) {

          URL.revokeObjectURL(url);

          // En cas d'échec de compression,
          // envoyer le fichier original.
          console.warn(
            'Compression impossible, utilisation de l’original :',
            error
          );

          resolve(fichier);

        }

      };

      image.onerror = () => {

        URL.revokeObjectURL(url);

        // Ne pas bloquer le téléversement.
        resolve(fichier);

      };

      image.src = url;

    });

  }

  // ==========================================
  // FORMATER LA TAILLE
  // ==========================================

  private formaterTaille(taille: number): string {

    if (taille < 1024 * 1024) {
      return `${(taille / 1024).toFixed(0)} Ko`;
    }

    return `${(taille / (1024 * 1024)).toFixed(2)} Mo`;

  }

  // ==========================================
  // EXTRAIRE LE FILE ID
  // ==========================================

  private extraireFileId(response: any): string | null {

    const identifiant =
      response?.data?.id ||
      response?.data?.fileId ||
      response?.data?.file?.id ||
      response?.data?.file?._id ||
      response?.id ||
      response?.fileId ||
      response?.file?.id ||
      null;

    return identifiant ? String(identifiant) : null;

  }

  // ==========================================
  // TÉLÉVERSER L'IMAGE HERO
  // ==========================================

  async envoyerImage(): Promise<void> {

    if (this.envoiEnCours) {
      return;
    }

    this.messageErreur = '';
    this.messageSucces = '';

    this.progressionPreparation = 0;

    if (!this.imageSelectionnee) {

      this.messageErreur =
        'Veuillez sélectionner une image.';

      return;
    }

    this.envoiEnCours = true;

    this.progressionPreparation = 10;

    this.cdr.detectChanges();

    try {

      const fichierOriginal = this.imageSelectionnee;

      console.log(
        'TAILLE IMAGE ORIGINALE :',
        this.formaterTaille(fichierOriginal.size)
      );

      // Compression avant l'envoi.
      this.progressionPreparation = 30;
      this.cdr.detectChanges();

      const fichierAEnvoyer =
        await this.compresserImage(fichierOriginal);

      this.progressionPreparation = 70;
      this.cdr.detectChanges();

      console.log(
        'TAILLE IMAGE À ENVOYER :',
        this.formaterTaille(fichierAEnvoyer.size)
      );

      // Vérification de la taille après compression.
      if (fichierAEnvoyer.size > 5 * 1024 * 1024) {

        throw new Error(
          'L’image dépasse encore la taille maximale de 5 Mo après compression.'
        );

      }

      // Téléversement sur le serveur.
      this.filesService.upload(
        fichierAEnvoyer,
        'HERO_IMAGE'
      )
      .pipe(
        finalize(() => {

          this.envoiEnCours = false;

          this.progressionPreparation = 0;

          this.cdr.detectChanges();

        })
      )
      .subscribe({

        next: (response: any) => {

          console.log(
            'RÉPONSE UPLOAD HERO :',
            response
          );

          const fileId = this.extraireFileId(response);

          if (!fileId) {

            this.imageId = null;
            this.fileIdTeleverse = null;

            this.messageErreur =
              'Le serveur n’a retourné aucun identifiant de fichier.';

            this.cdr.detectChanges();

            return;
          }

          this.fileIdTeleverse = fileId;

          this.imageId = fileId;

          this.messageSucces =
            'Image téléversée avec succès ! Vous pouvez maintenant ajouter le visuel.';

          this.messageErreur = '';

          console.log(
            'FILE ID HERO :',
            this.imageId
          );

          this.cdr.detectChanges();

        },

        error: (error: any) => {

          console.error(
            'ERREUR UPLOAD HERO :',
            error
          );

          this.imageId = null;
          this.fileIdTeleverse = null;

          this.messageErreur =
            error?.error?.error?.message ||
            error?.error?.message ||
            'Erreur lors du téléversement de l’image.';

          this.messageSucces = '';

          this.cdr.detectChanges();

        }

      });

    } catch (error: any) {

      console.error(
        'ERREUR PRÉPARATION IMAGE :',
        error
      );

      this.envoiEnCours = false;

      this.progressionPreparation = 0;

      this.messageErreur =
        error?.message ||
        'Impossible de préparer cette image.';

      this.cdr.detectChanges();

    }

  }

  // ==========================================
  // VALIDER LE LIEN DU BOUTON
  // ==========================================

  private validerButtonUrl(url: string): boolean {

    const lien = url.trim();

    if (!lien) {
      return false;
    }

    if (lien.startsWith('/')) {
      return true;
    }

    if (lien.startsWith('https://')) {

      try {

        const urlValidee = new URL(lien);

        return !!urlValidee.hostname;

      } catch {

        return false;

      }

    }

    return false;

  }

  // ==========================================
  // ENREGISTRER UN VISUEL
  // ==========================================

  enregistrerImage(): void {

    if (this.enregistrementEnCours || this.envoiEnCours) {
      return;
    }

    if (!this.imageId) {

      Swal.fire({
        icon: 'warning',
        title: 'Image manquante',
        text: 'Veuillez d’abord téléverser une image.',
        confirmButtonColor: '#172b4d'
      });

      return;
    }

    const buttonUrl =
      this.formulaire.buttonUrl.trim();

    if (!this.validerButtonUrl(buttonUrl)) {

      Swal.fire({
        icon: 'warning',
        title: 'Lien du bouton invalide',
        html: `
          Le lien doit commencer par <strong>/</strong>
          pour une page interne ou par
          <strong>https://</strong> pour un site externe.
          <br><br>
          Exemple interne : <strong>/produits</strong>
          <br>
          Exemple externe :
          <strong>https://makmel.com/produits</strong>
        `,
        confirmButtonColor: '#172b4d'
      });

      return;
    }

    this.enregistrementEnCours = true;

    this.messageErreur = '';

    const donneesImage = {

      imageId: this.imageId,

      title: this.formulaire.title.trim(),

      subtitle: this.formulaire.subtitle.trim(),

      buttonLabel: this.formulaire.buttonLabel.trim(),

      buttonUrl: buttonUrl,

      altText: this.formulaire.altText.trim(),

      sortOrder: Number(this.formulaire.sortOrder) || 0,

      isActive: this.formulaire.isActive

    };

    console.log(
      'DONNÉES ENVOYÉES POUR LE HERO :',
      donneesImage
    );

    const requete = this.imageEnModification
      ? this.adminImageService.modifierImage(
          this.imageEnModification.id,
          donneesImage
        )
      : this.adminImageService.ajouterImage(donneesImage);

    requete
      .pipe(
        finalize(() => {

          this.enregistrementEnCours = false;

          this.cdr.detectChanges();

        })
      )
      .subscribe({

        next: (response: any) => {

          console.log(
            'VISUEL HERO ENREGISTRÉ :',
            response
          );

          const modification =
            !!this.imageEnModification;

          this.reinitialiserFormulaire();

          this.chargerImages();

          Swal.fire({

            icon: 'success',

            title: modification
              ? 'Visuel modifié !'
              : 'Visuel ajouté !',

            text: modification
              ? 'Les modifications ont été enregistrées.'
              : 'Le visuel a été ajouté à la page d’accueil.',

            confirmButtonColor: '#172b4d'

          });

        },

        error: (error: any) => {

          console.error(
            'ERREUR ENREGISTREMENT HERO :',
            error
          );

          console.error(
            'DÉTAILS BACKEND :',
            JSON.stringify(error?.error, null, 2)
          );

          const detailsValidation =
            error?.error?.error?.details;

          const detailButtonUrl =
            Array.isArray(detailsValidation)
              ? detailsValidation.find(
                  (detail: any) =>
                    detail?.path === 'buttonUrl'
                )
              : null;

          this.messageErreur =
            detailButtonUrl?.message ||
            error?.error?.error?.message ||
            error?.error?.message ||
            'Impossible d’enregistrer le visuel.';

          Swal.fire({

            icon: 'error',

            title: 'Enregistrement impossible',

            text: this.messageErreur,

            confirmButtonColor: '#172b4d'

          });

        }

      });

  }

  // ==========================================
  // MODIFIER UN VISUEL
  // ==========================================

  modifierImage(image: ImageAccueil): void {

    if (!image?.id) {

      Swal.fire({
        icon: 'error',
        title: 'Identifiant manquant',
        text: 'Impossible de modifier ce visuel.',
        confirmButtonColor: '#172b4d'
      });

      return;
    }

    this.imageEnModification = image;

    this.imageId =
      image.imageId ||
      image.fileId ||
      image.file?.id ||
      image.image?.id ||
      null;

    this.fileIdTeleverse = this.imageId;

    this.formulaire = {

      title: image.title || '',

      subtitle: image.subtitle || '',

      buttonLabel: image.buttonLabel || '',

      buttonUrl: image.buttonUrl || '',

      altText: image.altText || '',

      sortOrder: image.sortOrder ?? 0,

      isActive: image.isActive

    };

    this.libererApercu();

    this.urlApercu = this.obtenirUrlImage(image);

    this.imageSelectionnee = null;

    this.messageErreur = '';
    this.messageSucces = '';

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });

    this.cdr.detectChanges();

  }

  // ==========================================
  // ANNULER LA MODIFICATION
  // ==========================================

  annulerModification(): void {

    this.reinitialiserFormulaire();

  }

  // ==========================================
  // RÉINITIALISER LE FORMULAIRE
  // ==========================================

  private reinitialiserFormulaire(): void {

    this.libererApercu();

    this.imageSelectionnee = null;

    this.fileIdTeleverse = null;

    this.imageId = null;

    this.imageEnModification = null;

    this.formulaire = this.formulaireVide();

    this.messageErreur = '';

    this.messageSucces = '';

    this.progressionPreparation = 0;

    this.envoiEnCours = false;

    this.enregistrementEnCours = false;

    this.cdr.detectChanges();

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
      image.imageId ||
      image.fileId ||
      image.file?.id ||
      image.image?.id;

    if (fileId) {

      return this.adminImageService.getImageUrl(
        String(fileId)
      );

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
        ? 'Activer ce visuel ?'
        : 'Désactiver ce visuel ?',

      text: nouveauStatut
        ? 'Ce visuel pourra être affiché sur la page d’accueil.'
        : 'Ce visuel ne sera plus affiché.',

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
              text: 'Le statut du visuel a été modifié.',
              confirmButtonColor: '#172b4d'
            });

          },

          error: (error: any) => {

            console.error(
              'ERREUR MODIFICATION STATUT :',
              error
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
  // SUPPRIMER UN VISUEL
  // ==========================================

  supprimerImage(image: ImageAccueil): void {

    if (!image?.id) {
      return;
    }

    Swal.fire({

      icon: 'warning',

      title: 'Supprimer ce visuel ?',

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
              title: 'Visuel supprimé',
              text: 'Le visuel a été supprimé avec succès.',
              confirmButtonColor: '#172b4d'
            });

          },

          error: (error: any) => {

            console.error(
              'ERREUR SUPPRESSION HERO :',
              error
            );

            Swal.fire({
              icon: 'error',
              title: 'Suppression impossible',

              text:
                error?.error?.error?.message ||
                error?.error?.message ||
                'Impossible de supprimer ce visuel.',

              confirmButtonColor: '#172b4d'
            });

          }

        });

    });

  }

}