import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Imagedacceuil } from './imagedacceuil';

describe('Imagedacceuil', () => {
  let component: Imagedacceuil;
  let fixture: ComponentFixture<Imagedacceuil>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [Imagedacceuil],
    }).compileComponents();

    fixture = TestBed.createComponent(Imagedacceuil);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
