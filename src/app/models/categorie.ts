
export interface CaracteristiqueCategorie {
  id?: string;
  name: string;
  type: 'TEXT' | 'NUMBER' | 'SELECT' | 'CHECKBOX';
  options: string[];
  isActive: boolean;
  required: boolean;
  useAsFilter: boolean;
}

export interface Categorie {
  id: string;
  name: string;
  parentId: string | null;
  description: string | null;
  imageId: string | null;
  sortOrder: number;
  isActive: boolean;
  caracteristiques?: CaracteristiqueCategorie[];
  parent?: Categorie | null;
}

export interface CategorieRequest {
  name: string;
  parentId?: string | null;
  description?: string;
  imageId?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  caracteristiques?: CaracteristiqueCategorie[];
}

export interface CategoriesListResponse {
  success: boolean;
  data: {
    items: Categorie[];
    total: number;
    page: number;
    limit: number;
  };
  message?: string;
}

export interface CategorieResponse {
  success: boolean;
  data: Categorie;
  message?: string;
}
