import { TestBed } from '@angular/core/testing';
import { AdminImagedacceuil } from './admin-imagedacceuil';

describe('AdminImagedacceuil', () => {
  let service: AdminImagedacceuil;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AdminImagedacceuil);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
