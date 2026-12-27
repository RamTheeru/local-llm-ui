import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { GeneratePageComponent } from './generate-page.component';

describe('GeneratePageComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GeneratePageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('starts in idle state and requires a prompt', () => {
    const fixture = TestBed.createComponent(GeneratePageComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.status()).toBe('idle');
    expect(fixture.componentInstance.form.invalid).toBe(true);
  });

  it('allows a prompt after validation', () => {
    const fixture = TestBed.createComponent(GeneratePageComponent);
    fixture.componentInstance.form.controls.prompt.setValue('Explain local AI');
    expect(fixture.componentInstance.form.valid).toBe(true);
  });
});
