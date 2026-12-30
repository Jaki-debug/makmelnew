import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminImagedacceuil } from './admin-imagedacceuil';

describe('AdminImagedacceuil', () => {
  let component: AdminImagedacceuil;
  let fixture: ComponentFixture<AdminImagedacceuil>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AdminImagedacceuil],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminImagedacceuil);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
