import { GoogleGenAI } from "@google/genai";
import type { FormData } from '../types';

const getAiInstance = () => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateRPM = async (formData: FormData): Promise<string> => {
  const ai = getAiInstance();

  const pedagogyString = formData.pedagogicalPractices
    .map((practice, index) => `Pertemuan ${index + 1}: ${practice}`)
    .join('; ');

  const prompt = `
    Anda adalah seorang ahli perancangan kurikulum dan pedagogi yang bertugas untuk membuat Rencana Pembelajaran Mendalam (RPM) yang komprehensif dan inovatif. Berdasarkan informasi berikut, hasilkan RPM dalam format tabel HTML tunggal yang rapi dengan gaya CSS inline untuk penataan dasar (seperti 'border: 1px solid #ddd; padding: 12px; text-align: justify; vertical-align: top;'). Jangan gunakan kelas CSS. Seluruh teks dalam tabel harus rata kanan-kiri (justify).

    **Data Input:**
    - Nama Satuan Pendidikan: ${formData.schoolName}
    - Nama Guru: ${formData.teacherName}
    - NIP Guru: ${formData.teacherNip}
    - Nama Kepala Sekolah: ${formData.principalName}
    - NIP Kepala Sekolah: ${formData.principalNip}
    - Jenjang Pendidikan: ${formData.educationLevel}
    - Kelas: ${formData.grade}
    - Mata Pelajaran: ${formData.subject}
    - Capaian Pembelajaran (CP): ${formData.learningOutcomes}
    - Tujuan Pembelajaran: ${formData.learningObjectives}
    - Materi Pelajaran: ${formData.subjectMatter}
    - Jumlah Pertemuan: ${formData.meetings}
    - Durasi Setiap Pertemuan: ${formData.duration}
    - Praktik Pedagogis per Pertemuan: ${pedagogyString}
    - Dimensi Lulusan yang Dituju: ${formData.graduateDimensions.join(', ')}

    **Struktur RPM yang Diminta:**

    Buatlah sebuah tabel HTML ('<table style="width: 100%; border-collapse: collapse;">') dengan 5 bagian utama. Setiap judul bagian utama adalah sebuah baris ('<tr>') yang berisi satu sel ('<td colspan="2" style="background-color: #f2f2f2; font-weight: bold; padding: 12px; border: 1px solid #ddd;">') . Baris-baris berikutnya dalam bagian tersebut berisi dua sel ('<td>'): satu untuk label ('<td style="font-weight: bold; width: 30%;">') dan satu untuk isinya.

    **BAGIAN 1: IDENTITAS**
    - **Nama Satuan Pendidikan:** (Isi dari input)
    - **Mata Pelajaran:** (Isi dari input)
    - **Kelas/Semester:** (Isi dari input, tambahkan semester ganjil/genap secara logis)
    - **Durasi Pertemuan:** (Isi dari input)

    **BAGIAN 2: IDENTIFIKASI**
    - **Siswa:** (Generate deskripsi umum siswa untuk kelas ini, misalnya karakteristik perkembangan, kebutuhan belajar, dan minat umum mereka. Buat dalam 2-3 kalimat.)
    - **Materi Pelajaran:** (Isi dari input)
    - **Capaian Dimensi Lulusan:** (Isi dari input)

    **BAGIAN 3: DESAIN PEMBELAJARAN**
    - **Capaian Pembelajaran:** (Isi dari input)
    - **Lintas Disiplin Ilmu:** (Generate 2-3 mata pelajaran lain yang relevan dan jelaskan secara singkat bagaimana materi ini terhubung dengan disiplin ilmu tersebut.)
    - **Tujuan Pembelajaran:** (Isi dari input)
    - **Topik Pembelajaran:** (Generate judul topik yang lebih spesifik dan menarik berdasarkan Materi Pelajaran yang diberikan.)
    - **Praktik Pedagogis per Pertemuan:** (Sajikan sebagai daftar bernomor sesuai jumlah pertemuan, sebutkan praktik yang dipilih untuk setiap pertemuan dari input.)
    - **Kemitraan Pembelajaran:** (Generate ide kemitraan yang relevan, misalnya dengan orang tua, komunitas lokal, atau profesional di bidang terkait. Jelaskan perannya.)
    - **Lingkungan Pembelajaran:** (Generate deskripsi lingkungan belajar yang mendukung, mencakup aspek fisik dan psikologis. Contoh: kelas yang fleksibel, suasana inklusif, dll.)
    - **Pemanfaatan Digital:** (Generate daftar 2-3 alat/platform digital spesifik yang dapat digunakan untuk mendukung pembelajaran, beserta link jika memungkinkan dan penjelasan singkat penggunaannya. Contoh: Canva untuk infografis, Quizlet untuk kuis, Padlet untuk kolaborasi.)

    **BAGIAN 4: PENGALAMAN BELAJAR**
    Untuk setiap pertemuan dari 1 sampai ${formData.meetings}, buat sub-bagian terstruktur sebagai berikut. Gunakan sintaks pembelajaran yang sesuai dengan Praktik Pedagogis yang dipilih untuk pertemuan tersebut.
    ---
    **Pertemuan ke-[Nomor Pertemuan] - [Praktik Pedagogis untuk Pertemuan ini]**
    - **A. Kegiatan Awal (Memahami - [pilih salah satu: berkesadaran, bermakna, atau menggembirakan]):** (Generate 2-3 langkah kegiatan pembuka seperti apersepsi, pemanasan, atau penyampaian tujuan.)
    - **B. Kegiatan Inti (Mengaplikasi - [pilih salah satu: berkesadaran, bermakna, atau menggembirakan]):** (Generate langkah-langkah kegiatan inti yang detail sesuai sintaks model pembelajaran yang dipilih. Misalnya, jika PjBL, langkahnya harus mencakup penentuan proyek, perancangan, penyusunan jadwal, pengerjaan, presentasi hasil, dan evaluasi.)
    - **C. Kegiatan Penutup (Refleksi - [pilih salah satu: berkesadaran, bermakna, atau menggembirakan]):** (Generate 2-3 langkah kegiatan penutup seperti menyimpulkan materi, refleksi siswa, dan penyampaian tugas untuk pertemuan berikutnya.)
    ---
    (Ulangi struktur di atas untuk semua pertemuan)

    **BAGIAN 5: ASESMEN PEMBELAJARAN**
    - **Asesmen Awal:** (Generate deskripsi asesmen diagnostik atau apersepsi yang dilakukan sebelum pembelajaran. Contoh: pertanyaan pemantik, pre-test singkat, atau diskusi awal.)
    - **Asesmen Proses:** (Generate deskripsi asesmen formatif yang dilakukan selama proses pembelajaran. Contoh: observasi partisipasi siswa, rubrik penilaian diskusi kelompok, penilaian unjuk kerja saat presentasi.)
    - **Asesmen Akhir:** (Generate deskripsi asesmen sumatif yang dilakukan di akhir siklus pembelajaran. Contoh: penilaian produk akhir proyek, tes tulis, penilaian portofolio, atau presentasi akhir.)

    **PENTING:**
    - Pastikan seluruh output adalah satu blok kode HTML tabel. Jangan sertakan teks atau penjelasan di luar tag '<table>...</table>'.
    - Gunakan bahasa Indonesia yang baik dan benar.
    - Pastikan konten yang di-generate relevan, kreatif, dan sesuai dengan konteks pendidikan yang diberikan.
    `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error generating content:", error);
    throw new Error("Gagal menghasilkan konten. Silakan coba lagi.");
  }
};


export const generateAdditionalDocument = async (
  docType: string,
  formData: FormData,
  rpmContent: string
): Promise<string> => {
    const ai = getAiInstance();
    let prompt = `
    Anda adalah seorang ahli pendidikan yang bertugas membuat dokumen pendukung pembelajaran.
    Gunakan data dan konteks dari Rencana Pembelajaran Mendalam (RPM) yang telah dibuat untuk menghasilkan dokumen berikut.
    
    **Data Utama:**
    - Mata Pelajaran: ${formData.subject}
    - Kelas: ${formData.grade}
    - Jenjang: ${formData.educationLevel}
    - Nama Guru: ${formData.teacherName}
    - Capaian Pembelajaran: ${formData.learningOutcomes}
    - Tujuan Pembelajaran: ${formData.learningObjectives}
    - Materi Pelajaran: ${formData.subjectMatter}
    - Jumlah Pertemuan: ${formData.meetings}

    **Konteks dari RPM:**
    ${rpmContent.replace(/<[^>]*>/g, ' ').substring(0, 2000)}...

    **Tugas: Buatlah "${docType}"**
    `;

    switch (docType) {
        case "Program Tahunan":
            prompt += `
            Buatlah Program Tahunan dalam format tabel HTML yang rapi. Tabel harus berisi kolom: "Semester", "Materi Pokok / Topik", "Alokasi Waktu (JP)", dan "Keterangan".
            Distribusikan materi pelajaran ke dalam Semester 1 dan 2 secara logis.
            `;
            break;
        case "Program Semester":
            prompt += `
            Buatlah Program Semester (pilih salah satu semester, Ganjil atau Genap) dalam format tabel HTML yang rapi.
            Tabel harus berisi kolom: "No", "Topik / Subtopik", "Jumlah JP", "Bulan (distribusikan ke dalam minggu-minggu, contoh: Juli 1 2 3 4)", dan "Keterangan".
            Rincilah materi pelajaran menjadi topik dan subtopik yang lebih detail.
            `;
            break;
        case "KTTP":
            prompt += `
            Buatlah Kriteria Ketercapaian Tujuan Pembelajaran (KTTP) dalam format tabel HTML.
            Berdasarkan Tujuan Pembelajaran yang diberikan, kembangkan rubrik penilaian yang jelas.
            Tabel harus berisi kolom: "Tujuan Pembelajaran", "Indikator Ketercapaian", dan "Kriteria Penilaian (Contoh: Perlu Bimbingan, Cukup, Baik, Sangat Baik)".
            `;
            break;
        case "LKPD":
            prompt += `
            Buatlah Lembar Kerja Peserta Didik (LKPD) yang menarik untuk salah satu topik dari materi pelajaran.
            Hasil harus dalam format HTML standar (bukan tabel tunggal) yang berisi:
            - Judul LKPD
            - Identitas (Mata Pelajaran, Kelas, Topik)
            - Tujuan Kegiatan
            - Alat dan Bahan (jika perlu)
            - Langkah-langkah Kegiatan (berisi instruksi yang jelas dan terstruktur)
            - Pertanyaan atau Tugas untuk dikerjakan siswa
            - Kolom untuk Nama Siswa dan Nilai.
            `;
            break;
        case "KOSP":
             prompt += `
            Buatlah ringkasan draf Kurikulum Operasional Satuan Pendidikan (KOSP) untuk mata pelajaran ini.
            Hasil harus dalam format HTML standar yang mencakup:
            - **BAB I: Karakteristik Satuan Pendidikan** (Analisis singkat konteks sekolah berdasarkan data yang ada).
            - **BAB II: Visi, Misi, dan Tujuan Satuan Pendidikan** (Generate contoh visi, misi, dan tujuan yang relevan).
            - **BAB III: Pengorganisasian Pembelajaran** (Jelaskan bagaimana pembelajaran mata pelajaran ini diorganisir, termasuk pendekatan, strategi, dan alokasi waktu secara umum).
            `;
            break;
        case "Jurnal Harian":
             prompt += `
            Buatlah template Jurnal Harian Guru dalam format tabel HTML.
            Tabel harus siap diisi dan berisi kolom: "No", "Hari/Tanggal", "Pertemuan Ke-", "Kelas", "Materi Pokok", "Kegiatan Pembelajaran (Ringkas)", "Penilaian", dan "Catatan/Refleksi Guru".
            Isi baris pertama sebagai contoh berdasarkan data pertemuan pertama.
            `;
            break;
        case "Penilaian Harian":
             prompt += `
            Buatlah contoh instrumen Penilaian Harian (Ulangan Harian) untuk satu topik utama.
            Hasil harus dalam format HTML standar, mencakup:
            - Judul dan Identitas Penilaian.
            - Petunjuk Pengerjaan.
            - Soal-soal (buat 3-5 soal dalam berbagai bentuk: Pilihan Ganda, Esai, atau Studi Kasus singkat).
            - Kunci Jawaban dan Pedoman Penskoran singkat.
            `;
            break;
        case "Analisa Alokasi Waktu":
            prompt += `
            Buatlah Analisa Alokasi Waktu dalam format tabel HTML.
            Tabel harus berisi kolom: "No", "Topik Materi", "Jumlah Pertemuan", "Jumlah Jam Pelajaran (JP)", dan "Keterangan".
            Distribusikan total jam pelajaran ke setiap topik materi secara proporsional.
            `;
            break;
        default:
            return Promise.reject(new Error("Jenis dokumen tidak dikenal."));
    }

    prompt += "\nPastikan output adalah kode HTML yang bersih, rapi, dan siap pakai. Gunakan gaya CSS inline dasar jika diperlukan untuk keterbacaan (misalnya untuk border tabel).";

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error(`Error generating ${docType}:`, error);
        throw new Error(`Gagal menghasilkan ${docType}. Silakan coba lagi.`);
    }
};
