import { Component, OnInit, AfterViewInit, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import * as L from 'leaflet';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

interface Overview {
  total_views: number;
  total_downloads: number;
  countries: { country: string; count: number }[];
}

interface MonthlyStat {
  month: string;
  count: number;
}

interface TopDocument {
  id: string;
  title: string;
  views: number;
}

@Component({
  selector: 'ds-analytics-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './analytics-dashboard.component.html',
  styleUrls: ['./analytics-dashboard.component.scss'],
})
export class AnalyticsDashboardComponent implements OnInit, AfterViewInit {
  @ViewChild('worldMap') mapContainer!: ElementRef;
  @ViewChild('monthlyChart') chartCanvas!: ElementRef;

  overview: Overview | null = null;
  monthly: MonthlyStat[] = [];
  topDocuments: TopDocument[] = [];

  loadingOverview = true;
  loadingMonthly = true;
  loadingTopDocs = true;
  errorMessage: string | null = null;

  private map: L.Map | null = null;
  private chart: Chart | null = null;

  // Approximation des coordonnées de quelques pays fréquents (à étendre selon vos besoins)
  private countryCoords: Record<string, [number, number]> = {
    SN: [14.4974, -14.4524], FR: [46.2276, 2.2137], US: [37.0902, -95.7129],
    CA: [56.1304, -106.3468], GB: [55.3781, -3.4360], DE: [51.1657, 10.4515],
    MA: [31.7917, -7.0926], CI: [7.5399, -5.5471], ML: [17.5707, -3.9962],
    BF: [12.2383, -1.5616], TG: [8.6195, 0.8248], BJ: [9.3077, 2.3158],
  };

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.http.get<Overview>('/api/analytics/overview').subscribe({
      next: (data) => { this.overview = data; this.loadingOverview = false; this.updateMap(); },
      error: () => { this.errorMessage = "Impossible de charger les statistiques."; this.loadingOverview = false; },
    });

    this.http.get<MonthlyStat[]>('/api/analytics/monthly').subscribe({
      next: (data) => { this.monthly = data; this.loadingMonthly = false; this.updateChart(); },
      error: () => { this.loadingMonthly = false; },
    });

    this.http.get<TopDocument[]>('/api/analytics/top-documents?limit=10').subscribe({
      next: (data) => { this.topDocuments = data; this.loadingTopDocs = false; },
      error: () => { this.loadingTopDocs = false; },
    });
  }

  ngAfterViewInit(): void {
    this.map = L.map(this.mapContainer.nativeElement).setView([15, 10], 2);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.map);
  }

  private updateMap(): void {
    if (!this.map || !this.overview) return;
    this.overview.countries.forEach(({ country, count }) => {
      const coords = this.countryCoords[country];
      if (coords) {
        L.circleMarker(coords, {
          radius: Math.min(6 + Math.sqrt(count), 30),
          fillColor: '#2563eb',
          color: '#1e40af',
          weight: 1,
          fillOpacity: 0.6,
        })
          .addTo(this.map!)
          .bindPopup(`<strong>${country}</strong><br>${count} vues`);
      }
    });
  }

  private updateChart(): void {
    if (!this.chartCanvas) return;
    this.chart = new Chart(this.chartCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: this.monthly.map(m => m.month),
        datasets: [{
          label: 'Vues mensuelles',
          data: this.monthly.map(m => m.count),
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37, 99, 235, 0.1)',
          fill: true,
          tension: 0.3,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } },
      },
    });
  }

  exportPDF(): void {
    window.open('/api/analytics/export/pdf', '_blank');
  }

  exportExcel(): void {
    window.open('/api/analytics/export/excel', '_blank');
  }
}
