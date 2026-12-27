import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { App } from './app';

describe('App', () => {
  afterEach(() => {
    localStorage.removeItem('local-llm-theme');
    document.documentElement.classList.remove('dark');
  });
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('restores the saved theme at startup', () => {
    localStorage.setItem('local-llm-theme', 'dark');
    TestBed.createComponent(App);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
