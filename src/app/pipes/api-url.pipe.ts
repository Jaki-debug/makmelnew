import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../environments/environment';

@Pipe({
  name: 'apiUrl',
  standalone: false,
})
export class ApiUrlPipe implements PipeTransform {
  transform(url: string | null | undefined): string {
    if (!url) {
      return '';
    }

    // Ancienne URL locale -> domaine de l'API
    url = url.replace(/^http:\/\/(localhost|127\.0\.0\.1):3000/, environment.apiOrigin);

    // URL relative qui commence par /api -> on ajoute le domaine
    if (url.startsWith('/api')) {
      return environment.apiOrigin + url;
    }

    // Autres cas (assets/..., URL déjà complète) : inchangé
    return url;
  }
}
