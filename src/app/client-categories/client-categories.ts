import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnInit,
  OnChanges,
  Output,
  SimpleChanges
} from '@angular/core';

import { Categorie } from '../models/categorie';

@Component({
  selector: 'app-client-categories',
  standalone: false,
  templateUrl: './client-categories.html',
  styleUrl: './client-categories.css'
})
export class ClientCategories implements OnInit, OnChanges {

  @Input() categories: Categorie[] = [];

  @Output() categorieSelectionnee = new EventEmitter<string>();

  categoriesPrincipales: Categorie[] = [];

  sousCategories: { [key: string]: Categorie[] } = {};

  // Identifiant de la catégorie sélectionnée
  categorieActive = '';

  // Identifiants des catégories actuellement ouvertes
  categoriesOuvertes: { [key: string]: boolean } = {};

  chargement = false;

  erreur = '';

  constructor(
    private changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.construireCategories();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['categories']) {
      this.construireCategories();
    }
  }

  /**
   * Construire les catégories principales et leurs enfants.
   */
  construireCategories(): void {

    this.sousCategories = {};

    const ids = new Set(
      this.categories.map(categorie => categorie.id)
    );

    this.categoriesPrincipales = this.categories.filter(
      categorie =>
        !categorie.parentId ||
        !ids.has(categorie.parentId)
    );

    for (const categorie of this.categories) {

      this.sousCategories[categorie.id] =
        this.categories
          .filter(
            enfant =>
              enfant.parentId === categorie.id &&
              enfant.id !== categorie.id
          )
          .sort(
            (a, b) => a.sortOrder - b.sortOrder
          );
    }

  }

  /**
   * Récupérer les sous-catégories directes.
   */
  getSousCategories(categorie: Categorie): Categorie[] {
    return this.sousCategories[categorie.id] || [];
  }

  /**
   * Déterminer le niveau hiérarchique d'une catégorie.
   */
  getNiveauCategorie(categorie: Categorie): number {

    let niveau = 0;
    let parentId = categorie.parentId;

    const parentsVisites = new Set<string>();

    while (
      parentId &&
      !parentsVisites.has(parentId)
    ) {

      parentsVisites.add(parentId);

      const parent = this.categories.find(
        c => c.id === parentId
      );

      if (!parent) {
        break;
      }

      niveau++;
      parentId = parent.parentId;
    }

    return niveau;
  }

  /**
   * Ouvrir ou fermer une catégorie au clic.
   */
  basculerCategorie(categorieId: string): void {

    const enfants = this.sousCategories[categorieId] || [];

    if (enfants.length === 0) {
      return;
    }

    this.categoriesOuvertes[categorieId] =
      !this.categoriesOuvertes[categorieId];

    this.changeDetectorRef.detectChanges();
  }

  /**
   * Vérifier si une catégorie est ouverte.
   */
  estCategorieOuverte(categorieId: string): boolean {
    return this.categoriesOuvertes[categorieId] === true;
  }

  /**
   * Sélectionner toutes les catégories.
   */
  selectionnerToutes(): void {

    this.categorieActive = '';

    this.categorieSelectionnee.emit('');

    this.changeDetectorRef.detectChanges();
  }

  /**
   * Sélectionner une catégorie principale ou secondaire.
   */
  selectionnerCategorie(categorie: Categorie): void {

    this.categorieActive = categorie.id;

    this.categorieSelectionnee.emit(categorie.id);

    this.changeDetectorRef.detectChanges();
  }

  /**
   * Sélectionner une sous-catégorie.
   */
  selectionnerSousCategorie(
    sousCategorie: Categorie
  ): void {

    this.categorieActive = sousCategorie.id;

    this.categorieSelectionnee.emit(sousCategorie.id);

    this.changeDetectorRef.detectChanges();
  }

  /**
   * Afficher le nom d'une catégorie.
   */
  afficherNomCategorie(categorie: Categorie): string {
    return categorie.name;
  }

}