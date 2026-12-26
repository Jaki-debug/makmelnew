
import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpHeaders
} from '@angular/common/http';

import { Observable } from 'rxjs';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  permissions: string[];
  mfaEnabled: boolean;
  mustChangePassword: boolean;
}

export interface LoginResponse {
  success: boolean;
  data: {
    mfaRequired?: boolean;
    mfaToken?: string;
    passwordChangeToken?: string;
    accessToken?: string;
    user?: User;
  };
  message: string;
}

export interface MfaVerifyResponse {
  success: boolean;
  data: {
    passwordChangeToken?: string;
    accessToken?: string;
    user?: User;
  };
  message: string;
}

export interface MeResponse {
  success: boolean;
  data: User;
  message: string;
}

export interface MfaSetupResponse {
  success: boolean;
  data: {
    secret: string;
    otpauthUrl: string;
  };
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class Auth {

  private apiUrl = 'http://localhost:3000/api/v1/auth';

  constructor(
    private http: HttpClient
  ) {}

  // =========================
  // HEADERS AUTHENTIFICATION
  // =========================

  private getAuthHeaders(): HttpHeaders {

    const token = this.getToken();

    return new HttpHeaders({
      Authorization: token
        ? `Bearer ${token}`
        : ''
    });
  }

  // =========================
  // CONNEXION
  // =========================

  login(
    email: string,
    password: string
  ): Observable<LoginResponse> {

    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      {
        email,
        password
      },
      {
        withCredentials: true
      }
    );
  }

  // =========================
  // MFA VERIFICATION
  // =========================

  verifyMfa(
    mfaToken: string,
    code: string
  ): Observable<MfaVerifyResponse> {

    return this.http.post<MfaVerifyResponse>(
      `${this.apiUrl}/mfa/verify`,
      {
        mfaToken,
        code
      },
      {
        withCredentials: true
      }
    );
  }

  // =========================
  // PROFIL UTILISATEUR
  // =========================

  me(): Observable<MeResponse> {

    return this.http.get<MeResponse>(
      `${this.apiUrl}/me`,
      {
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    );
  }

  // =========================
  // RENOUVELLEMENT TOKEN
  // =========================

  refresh(): Observable<any> {

    return this.http.post(
      `${this.apiUrl}/refresh`,
      {},
      {
        withCredentials: true
      }
    );
  }

  // =========================
  // DECONNEXION
  // =========================

  logout(): Observable<any> {

    return this.http.post(
      `${this.apiUrl}/logout`,
      {},
      {
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    );
  }

  // =========================
  // CHANGEMENT MOT DE PASSE
  // =========================

  changePassword(
    currentPassword: string,
    newPassword: string
  ): Observable<any> {

    return this.http.patch(
      `${this.apiUrl}/change-password`,
      {
        currentPassword,
        newPassword
      },
      {
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    );
  }

  // =========================
  // CHANGEMENT MOT DE PASSE OBLIGATOIRE
  // =========================

  changePasswordRequired(
    passwordChangeToken: string,
    currentPassword: string,
    newPassword: string
  ): Observable<any> {

    const headers = new HttpHeaders({
      Authorization: `Bearer ${passwordChangeToken}`
    });

    return this.http.post(
      `${this.apiUrl}/change-password-required`,
      {
        currentPassword,
        newPassword
      },
      {
        headers,
        withCredentials: true
      }
    );
  }

  // =========================
  // MFA SETUP
  // =========================

  mfaSetup(): Observable<MfaSetupResponse> {

    return this.http.post<MfaSetupResponse>(
      `${this.apiUrl}/mfa/setup`,
      {},
      {
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    );
  }

  // =========================
  // MFA CONFIRMATION
  // =========================

  mfaConfirm(
    code: string
  ): Observable<any> {

    return this.http.post(
      `${this.apiUrl}/mfa/confirm`,
      {
        code
      },
      {
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    );
  }

  // =========================
  // MFA DESACTIVATION
  // =========================

  mfaDisable(
    code: string
  ): Observable<any> {

    return this.http.post(
      `${this.apiUrl}/mfa/disable`,
      {
        code
      },
      {
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    );
  }

  // =========================
  // GESTION DU TOKEN
  // =========================

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getToken(): string | null {

    return localStorage.getItem(
      'accessToken'
    );
  }

  setToken(
    token: string
  ): void {

    localStorage.setItem(
      'accessToken',
      token
    );
  }

  removeToken(): void {

    localStorage.removeItem(
      'accessToken'
    );
  }

  // =========================
  // GESTION MFA TOKEN
  // =========================

  getMfaToken(): string | null {

    return localStorage.getItem(
      'mfaToken'
    );
  }

  setMfaToken(
    token: string
  ): void {

    localStorage.setItem(
      'mfaToken',
      token
    );
  }

  removeMfaToken(): void {

    localStorage.removeItem(
      'mfaToken'
    );
  }

  // =========================
  // GESTION PASSWORD CHANGE TOKEN
  // =========================

  getPasswordChangeToken(): string | null {

    return localStorage.getItem(
      'passwordChangeToken'
    );
  }

  setPasswordChangeToken(
    token: string
  ): void {

    localStorage.setItem(
      'passwordChangeToken',
      token
    );
  }

  removePasswordChangeToken(): void {

    localStorage.removeItem(
      'passwordChangeToken'
    );
  }

  // =========================
  // UTILISATEUR
  // =========================

  getUtilisateur(): User | null {

    const utilisateur = localStorage.getItem(
      'utilisateur'
    );

    if (!utilisateur) {
      return null;
    }

    try {
      return JSON.parse(utilisateur) as User;
    } catch {
      return null;
    }
  }

  setUtilisateur(
    utilisateur: User
  ): void {

    localStorage.setItem(
      'utilisateur',
      JSON.stringify(utilisateur)
    );
  }

  // =========================
  // ROLE
  // =========================

  getRole(): string | null {

    const utilisateur = this.getUtilisateur();

    if (
      !utilisateur ||
      !utilisateur.roles
    ) {
      return null;
    }

    return utilisateur.roles[0] || null;
  }

  // =========================
  // PERMISSIONS
  // =========================

  getPermissions(): string[] {

    const utilisateur = this.getUtilisateur();

    if (
      !utilisateur ||
      !utilisateur.permissions
    ) {
      return [];
    }

    return utilisateur.permissions;
  }

  hasPermission(
    permission: string
  ): boolean {

    return this
      .getPermissions()
      .includes(permission);
  }

  hasAnyPermission(
    permissions: string[]
  ): boolean {

    return permissions.some(
      permission =>
        this.hasPermission(permission)
    );
  }

  hasAllPermissions(
    permissions: string[]
  ): boolean {

    return permissions.every(
      permission =>
        this.hasPermission(permission)
    );
  }

  // =========================
  // SAUVEGARDE SESSION
  // =========================

  saveSession(
    accessToken: string,
    user: User
  ): void {

    this.setToken(accessToken);

    this.setUtilisateur(user);

    this.removeMfaToken();

    this.removePasswordChangeToken();
  }

  // =========================
  // RESTAURATION SESSION
  // =========================

  restoreSession(): Observable<MeResponse> {

    return this.me();
  }

  // =========================
  // SUPPRESSION SESSION
  // =========================

  clearSession(): void {

    localStorage.removeItem('accessToken');

    localStorage.removeItem('utilisateur');

    localStorage.removeItem('mfaToken');

    localStorage.removeItem('passwordChangeToken');
  }

}
