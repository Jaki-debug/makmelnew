
import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnChanges,
  SimpleChanges
} from '@angular/core';

import { Produit } from '../models/produit';

export interface FiltresClientProduit {
  minPrice?: number;
  maxPrice?: number;
  size?: string;
  color?: string;
  model?: string;
  brand?: string;
  inStock?: boolean;
}

@Component({
  selector: 'app-client-produit-filtres-couleur',
  standalone: false,
  templateUrl: './client-produit-filtres-couleur.html',
  styleUrl: './client-produit-filtres-couleur.css'
})
export class ClientProduitFiltresCouleurComponent implements OnChanges {

  @Input() categorieId = '';
  @Input() produits: Produit[] = [];

  @Output()
  filtresChanges = new EventEmitter<FiltresClientProduit>();

  minPrice: number | null = null;
  maxPrice: number | null = null;

  size = '';
  color = '';
  model = '';
  brand = '';

  disponibilite: 'all' | 'available' | 'unavailable' = 'all';

  erreur = '';

  afficherTaille = false;
  afficherCouleur = false;
  afficherModele = false;
  afficherMarque = false;

  tailles: string[] = [];
  couleurs: string[] = [];
  modeles: string[] = [];
  marques: string[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['produits'] || changes['categorieId']) {
      this.actualiserFiltres();
    }
  }

  private actualiserFiltres(): void {

    const produits = this.produits || [];

    const variantes = produits.flatMap(
      produit => produit.variants || []
    );

    this.tailles = this.extraireValeurs(
      variantes.map(variante => variante.size)
    );

    this.couleurs = this.extraireValeurs(
      variantes.map(variante => variante.color)
    );

    this.modeles = this.extraireValeurs(
      variantes.map(variante => variante.model)
    );

    this.marques = this.extraireValeurs(
      produits.map(produit => produit.brand)
    );

    this.afficherTaille = this.tailles.length > 0;
    this.afficherCouleur = this.couleurs.length > 0;
    this.afficherModele = this.modeles.length > 0;
    this.afficherMarque = this.marques.length > 0;

    if (!this.afficherTaille) this.size = '';
    if (!this.afficherCouleur) this.color = '';
    if (!this.afficherModele) this.model = '';
    if (!this.afficherMarque) this.brand = '';

    this.appliquerFiltres();
  }

  private extraireValeurs(valeurs: (string | null | undefined)[]): string[] {
    return [...new Set(
      valeurs
        .map(valeur => (valeur || '').trim())
        .filter(valeur => valeur.length > 0)
    )].sort((a, b) => a.localeCompare(b));
  }

  appliquerFiltres(): void {

    this.erreur = '';

    if (
      this.minPrice !== null &&
      this.maxPrice !== null &&
      this.minPrice > this.maxPrice
    ) {
      this.erreur =
        'Le prix minimum doit être inférieur au prix maximum.';
      return;
    }

    if (
      (this.minPrice !== null && this.minPrice < 0) ||
      (this.maxPrice !== null && this.maxPrice < 0)
    ) {
      this.erreur = 'Les prix ne peuvent pas être négatifs.';
      return;
    }

    const filtres: FiltresClientProduit = {};

    if (this.minPrice !== null) {
      filtres.minPrice = this.minPrice;
    }

    if (this.maxPrice !== null) {
      filtres.maxPrice = this.maxPrice;
    }

    if (this.afficherTaille && this.size) {
      filtres.size = this.size;
    }

    if (this.afficherCouleur && this.color) {
      filtres.color = this.color;
    }

    if (this.afficherModele && this.model) {
      filtres.model = this.model;
    }

    if (this.afficherMarque && this.brand) {
      filtres.brand = this.brand;
    }

    if (this.disponibilite !== 'all') {
      filtres.inStock = this.disponibilite === 'available';
    }

    this.filtresChanges.emit(filtres);
  }

  reinitialiserFiltres(): void {

    this.minPrice = null;
    this.maxPrice = null;

    this.size = '';
    this.color = '';
    this.model = '';
    this.brand = '';

    this.disponibilite = 'all';
    this.erreur = '';

    this.filtresChanges.emit({});
  }
}
