# Smart House 1 — Web Control Room

Aplikasi web pemantauan dan pengendalian rumah pintar untuk proyek **Smart House 1 (Kelompok 4 — Praktikum Pemrograman IoT, Informatika ITENAS)**. Web Control Room ini dibangun dengan Next.js dan terhubung langsung ke backend Supabase yang sama dengan aplikasi mobile Flutter Smart House 1.

## Fitur Utama

- **Dashboard Ringkasan (`/`)**: Panel showcase visual Smart House 1 dengan kartu kaca `Ringkasan Rumah` (semi-circle gauge status online, keamanan, dan otomatisasi), kartu energi segmented bar, aktivitas & tren sensor (histogram dan stepped area chart kadar gas `ppm`), kartu metrik cepat (`Suhu Ruang`, `Kelembapan`, `Slot Parkiran`, `Jemuran & Lampu`), serta panel kontrol cepat perangkat, riwayat controlling, dan notifikasi terbaru.
- **Grafik Sensor (`/grafik`)**: Visualisasi interaktif data historis dan real-time dari tabel `sensor_readings` menggunakan Recharts dengan pilihan mode (`Area`, `Garis`, `Batang`), toggle garis `Rata-rata`, slider `Zoom` rentang waktu, zona ambang bahaya otomatis, penjelasan kondisi sensor dalam bahasa Indonesia, angka beranimasi halus, filter subsistem/parameter/waktu, serta ekspor cepat ke CSV.
- **Kontrol & Otomatisasi (`/kontrol`)**: Pengendalian manual dan toggle mode otomatis untuk `Palang Parkir`, `Jemuran Pakaian`, `Lampu LED Rumah`, dan `Alarm Darurat` (dengan dialog konfirmasi untuk perangkat yang memiliki `requires_confirmation`), serta **Riwayat Controlling** gabungan dari `device_commands` dan `control_logs`.
- **Notifikasi (`/notifikasi`)**: Daftar peringatan sistem dengan filter `Semua` / `Belum Dibaca`, filter tingkat keparahan (`critical`, `warning`, `info`), filter subsistem, toggle aktivasi peringatan, serta aksi `Tandai dibaca` dan `Dibaca Semua`.
- **Laporan & Data (`/laporan`)**: Ekspor laporan ke format `.xlsx` (termasuk bundel multi-sheet lengkap) dan `.csv`, serta impor data massal dari file `.xlsx`, `.xls`, atau `.csv` ke tabel `sensor_readings` dan `notifications` dengan unduhan template dan validasi baris.
- **Pengaturan (`/pengaturan`)**: Informasi akun dan peran pengguna (`profiles`), status koneksi Supabase, Realtime, keanggotaan `house_members`, diagnostik jumlah data tiap tabel, serta preferensi tema (`Mode Gelap` / `Mode Terang`) dan `Peringatan Notifikasi`.
- **Sinkronisasi Real-Time & Penanganan RLS**: Menggunakan Supabase Realtime (`postgres_changes`) dan autentikasi `signInWithPassword`, dengan tampilan state yang bersih saat tabel kosong atau dibatasi Row Level Security (RLS).

## Arsitektur & Alur Sistem

### 1. Alur Data & Sinkronisasi Real-Time

```mermaid
flowchart LR
    IoT["Perangkat IoT dan Aplikasi Mobile"] -->|"Tulis pembacaan sensor dan status"| DB[("Supabase PostgreSQL + RLS")]
    Web["Web Control Room (Next.js)"] -->|"Autentikasi (Auth) dan Query"| DB
    Web -->|"Kirim perintah (device_commands)"| DB
    DB -->|"Stream perubahan (postgres_changes)"| RT["Supabase Realtime"]
    RT -->|"Update otomatis state UI"| Web
```

### 2. Alur Pengendalian Perangkat

```mermaid
flowchart TD
    A["Pengguna menekan tombol aksi atau switch Mode Otomatis"] --> B{"Apakah perangkat butuh konfirmasi?"}
    B -->|"Ya"| C["Tampilkan dialog konfirmasi"]
    B -->|"Tidak"| D["Insert baris baru ke tabel device_commands (status: sending)"]
    C -->|"Konfirmasi"| D
    C -->|"Batal"| Z["Aksi dibatalkan"]
    D --> E["Perangkat / Backend memproses perintah"]
    E --> F["Update status device_commands (success / failed) dan tabel devices"]
    F --> G["Supabase Realtime mendorong perubahan ke Web Control Room"]
    G --> H["Status perangkat dan Riwayat Controlling terbarui otomatis"]
```

### 3. Alur Koneksi Kode Web ke IoT (Per Layer)

Supabase berperan sebagai jembatan tengah antara perangkat IoT/ESP32 dan aplikasi web. Di dalam kode, rantai koneksinya terpisah per layer agar mudah ditelusuri:

```mermaid
flowchart LR
    HW["Perangkat IoT / ESP32"] <-->|"Kirim data & baca perintah"| SB[("Supabase (PostgreSQL + Realtime)")]
    SB <-->|"Koneksi API & WebSocket"| CFG[".env.local & src/lib/supabase.ts"]
    CFG --> IOT["src/iot/* (telemetryService, controlService, realtimeService, notificationService, authService, parser)"]
    IOT --> STATE["src/state/SmartHouseContext.tsx (useSmartHouse)"]
    STATE --> UI["src/ui/* (Dashboard, Grafik, Kontrol, Notifikasi, Laporan, Pengaturan)"]
```

## Daftar Sensor & Aktuator

| Subsistem | Sensor yang Dipakai | Parameter / Ambang Otomatisasi | Aktuator (Perangkat) |
| --- | --- | --- | --- |
| **Parkiran** (`parking`) | Sensor kendaraan masuk & sensor slot parkir (IR / ultrasonik) | Jumlah slot terisi (`0/2` - `2/2`) dan deteksi kendaraan masuk | **Palang Parkir** (`parking_gate`) — buka otomatis saat kendaraan terdeteksi |
| **Jemuran & Lampu** (`laundry_light`) | Sensor Suhu (`°C`), Kelembapan (`%`), Hujan, dan Cahaya (LDR) | Kelembapan `> 75%` atau hujan menarik jemuran masuk; kondisi gelap menyalakan lampu | **Jemuran Pakaian** (`clothesline`) & **Lampu LED Rumah** (`house_lamp`) |
| **Keamanan** (`safety`) | Sensor Kadar Gas (`ppm`) & Sensor Api (Flame) | Gas `> 230 ppm` atau api terdeteksi mengaktifkan sirine dan notifikasi kritis | **Alarm Darurat** (`safety_alarm`) |
| **Energi** (`energy`) | Sensor Tegangan Panel Surya (`V`) & Kapasitas Baterai (`%`, status `Charging`) | Pemantauan pengisian daya panel surya dan peringatan baterai rendah (`< 30%`) | Pemantauan daya dan notifikasi |

## Pemisahan Layer Kode (`src/`)

Basis kode dipisahkan secara tegas antara **layer koneksi IoT/Supabase** dan **layer UI**:

- `src/iot/`: seluruh service koneksi Supabase (`authService`, `telemetryService`, `controlService`, `notificationService`, `realtimeService`), tipe skema database (`types.ts`), dan parser payload JSONB sensor (`parser.ts`).
- `src/state/`: `SmartHouseContext.tsx` yang menghubungkan layanan pada `src/iot/` ke React state dan aksi UI.
- `src/ui/`: seluruh komponen tampilan (`common/`, `layout/`, `views/`) tanpa pemanggilan langsung ke client Supabase.
- `src/app/`: route entrypoints tipis Next.js App Router (`/`, `/grafik`, `/kontrol`, `/notifikasi`, `/laporan`, `/pengaturan`).
- `src/lib/`: konfigurasi `supabase.ts`, konstanta navigasi (`constants.ts`), pemformat tanggal/status (`formatters.ts`), dan utilitas Excel/CSV (`spreadsheet.ts`).

```text
src/
├── app/                              # Route entrypoints Next.js App Router
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx
│   ├── grafik/page.tsx
│   ├── kontrol/page.tsx
│   ├── notifikasi/page.tsx
│   ├── laporan/page.tsx
│   └── pengaturan/page.tsx
├── iot/                              # Layer koneksi IoT, Supabase, Realtime, & parser
│   ├── authService.ts                # Autentikasi, profil, & cek house_members
│   ├── controlService.ts             # Perangkat, device_commands, & control_logs
│   ├── notificationService.ts        # Baca & tandai dibaca notifications
│   ├── parser.ts                     # Parser JSONB readings/metrics & ekstraktor visual
│   ├── realtimeService.ts            # Langganan postgres_changes Supabase Realtime
│   ├── telemetryService.ts           # Subsystems, sensor_readings, & batch insert
│   └── types.ts                      # Definisi tipe TypeScript seluruh tabel database
├── state/
│   └── SmartHouseContext.tsx         # State global, aksi perangkat, tema, & toast
├── ui/                               # Layer tampilan (tanpa query Supabase langsung)
│   ├── common/
│   │   ├── AnimatedNumber.tsx
│   │   ├── ConfirmDialog.tsx
│   │   ├── EmptyOrRlsState.tsx
│   │   ├── StatusBadge.tsx
│   │   ├── SubsystemIcon.tsx
│   │   └── Switch.tsx
│   ├── layout/
│   │   ├── AuthModal.tsx
│   │   └── ControlRoomShell.tsx
│   └── views/
│       ├── dashboard/
│       │   ├── DashboardView.tsx
│       │   ├── EnergySegmentedCard.tsx
│       │   ├── GasSteppedCard.tsx
│       │   ├── HeroShowcaseCard.tsx
│       │   ├── HistogramTrendCard.tsx
│       │   ├── OperationalStrip.tsx
│       │   ├── QuickMetricsGrid.tsx
│       │   └── SensorBarsCard.tsx
│       ├── sensors/
│       │   ├── ParameterChartCard.tsx
│       │   └── SensorChartsView.tsx
│       ├── control/
│       │   ├── ControlHistoryList.tsx
│       │   ├── DeviceControlCard.tsx
│       │   └── DeviceControlView.tsx
│       ├── notifications/
│       │   └── NotificationsView.tsx
│       ├── reports/
│       │   ├── ExportPanel.tsx
│       │   ├── ImportPanel.tsx
│       │   └── ReportsView.tsx
│       └── settings/
│           └── SettingsView.tsx
└── lib/
    ├── constants.ts
    ├── formatters.ts
    ├── sensorInsights.ts
    ├── spreadsheet.ts
    └── supabase.ts
```

## Teknologi yang Digunakan

| Komponen | Paket / Versi |
| --- | --- |
| Framework | Next.js 16 (`next@16.5.1`) dengan App Router |
| UI Library | React 19 (`react@19.3.1`), TypeScript 5 |
| Styling | Tailwind CSS v4 (`tailwindcss@4.3.3`) |
| Backend & Realtime | `@supabase/supabase-js` |
| Grafik Sensor | `recharts` |
| Export & Import Data | `xlsx` |
| Ikon | `lucide-react` |

## Skema Tabel Supabase

| Tabel | Kolom Utama | Kegunaan |
| --- | --- | --- |
| `profiles` | `id`, `name`, `role`, `created_at` | Data nama dan peran pengguna |
| `house_members` | `user_id`, `added_at` | Daftar pengguna yang memiliki akses rumah (RLS) |
| `subsystems` | `type`, `title`, `is_online`, `has_alert`, `readings`, `metrics`, `last_seen_at`, `updated_at` | Status dan metrik terkini 4 subsistem rumah |
| `devices` | `id`, `subsystem`, `name`, `is_auto_mode`, `automation_rule`, `is_active`, `active_label`, `inactive_label`, `action_on_label`, `action_off_label`, `requires_confirmation`, `updated_at` | Konfigurasi dan status aktual 4 perangkat |
| `device_commands` | `id`, `device_id`, `target_active`, `target_auto_mode`, `command_label`, `status`, `actor`, `requested_by`, `error`, `created_at`, `completed_at` | Antrean dan status eksekusi perintah kontrol |
| `sensor_readings` | `id`, `subsystem`, `parameter_name`, `unit`, `value`, `recorded_at` | Riwayat pembacaan sensor untuk grafik dan laporan |
| `notifications` | `id`, `alert_key`, `title`, `message`, `subsystem`, `severity`, `is_read`, `created_at` | Peringatan bahaya dan informasi sistem |
| `control_logs` | `id`, `device_name`, `command_label`, `created_at`, `status` | Log riwayat controlling tambahan (opsional jika tersedia) |

## Cara Menjalankan Secara Lokal

### 1. Prasyarat

- Node.js versi 20 atau lebih baru
- Project Supabase yang sudah memiliki tabel pada skema di atas

### 2. Instalasi Dependensi

```bash
cd smarthouse-web
npm install
```

### 3. Konfigurasi Environment

Buat file `.env.local` di dalam folder `smarthouse-web`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key-anda>
```

### 4. Konfigurasi Akses Pengguna (RLS) & Realtime di Supabase

Jika tabel mengaktifkan Row Level Security (RLS):

1. Buat atau pilih akun di **Supabase Dashboard -> Authentication -> Users**.
2. Salin **User UID** akun tersebut dan masukkan ke tabel **`house_members`** pada kolom `user_id`.
3. *(Opsional)* Tambahkan baris dengan `id` yang sama pada tabel **`profiles`** untuk menampilkan nama dan peran pengguna di Dashboard serta Pengaturan.
4. Pastikan publikasi **Realtime** diaktifkan pada tabel `subsystems`, `devices`, `device_commands`, dan `notifications` (serta `sensor_readings` / `control_logs` jika diperlukan) agar perubahan langsung tampil tanpa muat ulang.

### 5. Menjalankan Aplikasi

```bash
# Mode development
npm run dev

# Pemeriksaan lint
npm run lint

# Build produksi & jalankan server
npm run build
npm run start
```

Buka `http://localhost:3000` di browser, lalu masuk menggunakan tombol **Masuk Akun Supabase**.
