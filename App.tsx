import React, { useState, useCallback, useEffect, useMemo } from 'react';
import type { FormData } from './types';
import { EducationLevel, PedagogicalPractice, GraduateDimension } from './types';
import { EDUCATION_LEVELS, GRADES, PEDAGOGICAL_PRACTICES, GRADUATE_DIMENSIONS } from './constants';
import { generateRPM, generateAdditionalDocument } from './services/geminiService';

// Add declaration for html-docx-js library, which is loaded from a script tag in index.html
declare const htmlDocx: any;

type FormErrors = Partial<Record<keyof FormData | 'form', string>>;

const App: React.FC = () => {
  const [formData, setFormData] = useState<FormData>({
    schoolName: '',
    teacherName: '',
    teacherNip: '',
    principalName: '',
    principalNip: '',
    educationLevel: '',
    grade: '',
    subject: '',
    learningOutcomes: '',
    learningObjectives: '',
    subjectMatter: '',
    meetings: 1,
    duration: '2 x 45 menit',
    pedagogicalPractices: [PedagogicalPractice.INQUIRY],
    graduateDimensions: [],
  });

  const [generatedRPM, setGeneratedRPM] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [copySuccess, setCopySuccess] = useState<string>('');
  const [exportError, setExportError] = useState<string>('');

  // State for modal
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalContent, setModalContent] = useState<string>('');
  const [modalTitle, setModalTitle] = useState<string>('');
  const [isSecondaryLoading, setIsSecondaryLoading] = useState<boolean>(false);


  const availableGrades = useMemo(() => {
    return formData.educationLevel ? GRADES[formData.educationLevel] : [];
  }, [formData.educationLevel]);

  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      grade: availableGrades.length > 0 ? availableGrades[0] : ''
    }));
  }, [availableGrades]);


  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormData]) {
        setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  }, [errors]);

  const handleMeetingsChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const meetings = Math.max(1, parseInt(e.target.value, 10) || 1);
    setFormData(prev => {
      const newPractices = Array.from({ length: meetings }, (_, i) => prev.pedagogicalPractices[i] || PedagogicalPractice.INQUIRY);
      return { ...prev, meetings, pedagogicalPractices: newPractices };
    });
  }, []);

  const handlePracticeChange = useCallback((index: number, value: PedagogicalPractice) => {
    setFormData(prev => {
      const newPractices = [...prev.pedagogicalPractices];
      newPractices[index] = value;
      return { ...prev, pedagogicalPractices: newPractices };
    });
  }, []);

  const handleDimensionChange = useCallback((dimension: GraduateDimension) => {
    setFormData(prev => {
      const newDimensions = prev.graduateDimensions.includes(dimension)
        ? prev.graduateDimensions.filter(d => d !== dimension)
        : [...prev.graduateDimensions, dimension];
      return { ...prev, graduateDimensions: newDimensions };
    });
     if (errors.graduateDimensions) {
        setErrors(prev => ({ ...prev, graduateDimensions: undefined }));
    }
  }, [errors]);
  
  const validateForm = (): FormErrors => {
    const newErrors: FormErrors = {};
    const requiredFields: { key: keyof FormData; label: string }[] = [
      { key: 'schoolName', label: 'Nama Satuan Pendidikan' },
      { key: 'teacherName', label: 'Nama Guru' },
      { key: 'teacherNip', label: 'NIP Guru' },
      { key: 'principalName', label: 'Nama Kepala Sekolah' },
      { key: 'principalNip', label: 'NIP Kepala Sekolah' },
      { key: 'educationLevel', label: 'Jenjang Pendidikan' },
      { key: 'grade', label: 'Kelas' },
      { key: 'subject', label: 'Mata Pelajaran' },
      { key: 'learningOutcomes', label: 'Capaian Pembelajaran' },
      { key: 'learningObjectives', label: 'Tujuan Pembelajaran' },
      { key: 'subjectMatter', label: 'Materi Pelajaran' },
      { key: 'duration', label: 'Durasi Setiap Pertemuan' },
    ];
  
    requiredFields.forEach(({ key, label }) => {
      if (!formData[key] || (typeof formData[key] === 'string' && !(formData[key] as string).trim())) {
        newErrors[key] = `${label} wajib diisi.`;
      }
    });
  
    if (formData.graduateDimensions.length === 0) {
      newErrors.graduateDimensions = "Pilih minimal satu Dimensi Lulusan.";
    }

    if (formData.meetings < 1) {
        newErrors.meetings = "Jumlah pertemuan minimal 1.";
    }
  
    return newErrors;
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        setError("Harap perbaiki kesalahan pada formulir sebelum mengirim.");
        return;
    }
    
    setErrors({});
    setIsLoading(true);
    setError('');
    setGeneratedRPM('');
    try {
      const result = await generateRPM(formData);
      setGeneratedRPM(result);
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyAndOpen = async (contentId: string) => {
    const outputElement = document.getElementById(contentId);
    if (!outputElement) {
        setCopySuccess('Gagal menyalin: Konten tidak ditemukan.');
        return;
    }
    
    const signatureHTML = `
      <div style="margin-top: 40px; width: 100%; font-family: sans-serif; font-size: 14px; page-break-inside: avoid;">
        <div style="float: left; width: 45%; text-align: center;">
          <p>Mengetahui,</p>
          <p>Kepala Sekolah</p>
          <br><br><br><br>
          <p style="font-weight: bold; text-decoration: underline;">${formData.principalName}</p>
          <p>NIP. ${formData.principalNip}</p>
        </div>
        <div style="float: right; width: 45%; text-align: center;">
          <p>&nbsp;</p>
          <p>Guru Mata Pelajaran</p>
          <br><br><br><br>
          <p style="font-weight: bold; text-decoration: underline;">${formData.teacherName}</p>
          <p>NIP. ${formData.teacherNip}</p>
        </div>
        <div style="clear: both;"></div>
      </div>
    `;

    const fullHtml = outputElement.innerHTML + (contentId === 'rpm-output-content' ? signatureHTML : '');

    try {
        const blob = new Blob([fullHtml], { type: 'text/html' });
        const clipboardItem = new ClipboardItem({ 'text/html': blob });
        await navigator.clipboard.write([clipboardItem]);
        setCopySuccess('Konten berhasil disalin! Buka tab baru dan tempel (Ctrl+V).');
        window.open('https://docs.google.com/document/create', '_blank');
        setTimeout(() => setCopySuccess(''), 5000);
    } catch (err) {
        console.error('Failed to copy: ', err);
        setCopySuccess('Gagal menyalin konten. Browser Anda mungkin tidak mendukung fitur ini.');
        setTimeout(() => setCopySuccess(''), 5000);
    }
  };

  const handleExportToWord = useCallback((contentId: string, title: string) => {
    setExportError('');
    if (typeof htmlDocx === 'undefined') {
        setExportError('Gagal mengekspor: Pustaka ekspor tidak dapat dimuat. Coba segarkan halaman.');
        setTimeout(() => setExportError(''), 5000);
        return;
    }
    
    const outputElement = document.getElementById(contentId);
    if (!outputElement) {
        setExportError('Gagal mengekspor: Konten tidak ditemukan.');
        setTimeout(() => setExportError(''), 5000);
        return;
    }

    const signatureHTML = `
       <div style="margin-top: 40px; width: 100%; font-family: sans-serif; font-size: 14px; page-break-inside: avoid;">
        <div style="float: left; width: 45%; text-align: center;">
          <p>Mengetahui,</p>
          <p>Kepala Sekolah</p>
          <br><br><br><br>
          <p style="font-weight: bold; text-decoration: underline;">${formData.principalName}</p>
          <p>NIP. ${formData.principalNip}</p>
        </div>
        <div style="float: right; width: 45%; text-align: center;">
          <p>&nbsp;</p>
          <p>Guru Mata Pelajaran</p>
          <br><br><br><br>
          <p style="font-weight: bold; text-decoration: underline;">${formData.teacherName}</p>
          <p>NIP. ${formData.teacherNip}</p>
        </div>
        <div style="clear: both;"></div>
      </div>
    `;

    const sourceHTML = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
        </head>
        <body>
          ${outputElement.innerHTML}
          ${contentId === 'rpm-output' ? signatureHTML : ''}
        </body>
      </html>
    `;

    try {
        const fileBlob = htmlDocx.asBlob(sourceHTML, {
            orientation: 'portrait',
            margins: { top: 720, right: 720, bottom: 720, left: 720 }
        });

        const fileName = `${title.replace(/ /g, '_')}-${formData.subject.replace(/ /g, '_')}.docx`;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(fileBlob);
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

    } catch (err) {
        console.error('Failed to export to Word: ', err);
        setExportError('Gagal mengekspor konten. Silakan coba lagi.');
        setTimeout(() => setExportError(''), 5000);
    }
  }, [formData]);

  const handleGenerateAdditionalDoc = async (docType: string) => {
    setModalTitle(docType);
    setIsModalOpen(true);
    setIsSecondaryLoading(true);
    setModalContent('');
    setExportError('');

    try {
        const result = await generateAdditionalDocument(docType, formData, generatedRPM);
        setModalContent(result);
    } catch (err: any) {
        setModalContent(`<p class="text-red-500">${err.message || 'Terjadi kesalahan.'}</p>`);
    } finally {
        setIsSecondaryLoading(false);
    }
  };


  return (
    <div className="bg-slate-50 min-h-screen font-sans text-slate-800">
      <header className="bg-white shadow-md">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-slate-900">Generator RPM</h1>
          <p className="text-slate-600 mt-1">Buat Rencana Pembelajaran Mendalam dengan Cepat dan Mudah</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Section */}
        <div className="lg:col-span-1 bg-white p-6 rounded-lg shadow-lg h-fit">
          <h2 className="text-2xl font-semibold mb-6 border-b pb-3">Isi Data Pembelajaran</h2>
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {/* Input fields */}
            <InputField label="Nama Satuan Pendidikan" name="schoolName" value={formData.schoolName} onChange={handleInputChange} error={errors.schoolName} />
            <InputField label="Nama Guru" name="teacherName" value={formData.teacherName} onChange={handleInputChange} error={errors.teacherName} />
            <InputField label="NIP Guru" name="teacherNip" value={formData.teacherNip} onChange={handleInputChange} error={errors.teacherNip} />
            <InputField label="Nama Kepala Sekolah" name="principalName" value={formData.principalName} onChange={handleInputChange} error={errors.principalName} />
            <InputField label="NIP Kepala Sekolah" name="principalNip" value={formData.principalNip} onChange={handleInputChange} error={errors.principalNip} />
            
            <SelectField label="Jenjang Pendidikan" name="educationLevel" value={formData.educationLevel} onChange={handleInputChange} options={EDUCATION_LEVELS.map(l => ({value: l.value, label: l.label}))} error={errors.educationLevel} />

            {formData.educationLevel && (
                 <SelectField label="Kelas" name="grade" value={formData.grade} onChange={handleInputChange} options={availableGrades.map(g => ({ value: g, label: `Kelas ${g}` }))} error={errors.grade} />
            )}

            <InputField label="Mata Pelajaran" name="subject" value={formData.subject} onChange={handleInputChange} error={errors.subject} />
            <TextareaField label="Capaian Pembelajaran (CP)" name="learningOutcomes" value={formData.learningOutcomes} onChange={handleInputChange} showAiIcon error={errors.learningOutcomes} />
            <TextareaField label="Tujuan Pembelajaran" name="learningObjectives" value={formData.learningObjectives} onChange={handleInputChange} showAiIcon error={errors.learningObjectives} />
            <TextareaField label="Materi Pelajaran" name="subjectMatter" value={formData.subjectMatter} onChange={handleInputChange} error={errors.subjectMatter} />
            
            <InputField label="Jumlah Pertemuan" name="meetings" type="number" value={formData.meetings.toString()} onChange={handleMeetingsChange} min="1" error={errors.meetings} />
            <InputField label="Durasi Setiap Pertemuan" name="duration" value={formData.duration} onChange={handleInputChange} placeholder="Contoh: 2 x 35 menit" error={errors.duration} />

            <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Praktik Pedagogis per Pertemuan</label>
                <div className="space-y-3">
                {Array.from({ length: formData.meetings }).map((_, i) => (
                    <SelectField key={i} label={`Pertemuan ${i + 1}`} name={`practice_${i}`} value={formData.pedagogicalPractices[i]} onChange={(e) => handlePracticeChange(i, e.target.value as PedagogicalPractice)} options={PEDAGOGICAL_PRACTICES.map(p => ({value: p, label: p}))} hideLabel={false} />
                ))}
                </div>
            </div>

             <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Dimensi Lulusan</label>
                 {errors.graduateDimensions && <p className="mb-2 text-xs text-red-600">{errors.graduateDimensions}</p>}
                <div className="grid grid-cols-2 gap-2">
                    {GRADUATE_DIMENSIONS.map(dim => (
                        <Checkbox key={dim} label={dim} checked={formData.graduateDimensions.includes(dim)} onChange={() => handleDimensionChange(dim)} />
                    ))}
                </div>
            </div>

            <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors duration-300">
              {isLoading ? 'Memproses...' : 'Generate RPM'}
            </button>
            {error && Object.keys(errors).length > 0 && <p className="text-red-500 text-sm mt-2">{error}</p>}
          </form>
        </div>

        {/* Output Section */}
        <div className="lg:col-span-2">
            {isLoading && (
                 <div className="flex justify-center items-center h-full bg-white p-6 rounded-lg shadow-lg">
                    <div className="text-center">
                        <svg className="animate-spin h-12 w-12 text-blue-600 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="to 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        <p className="mt-4 text-slate-600">AI sedang merancang Rencana Pembelajaran Anda...</p>
                    </div>
                 </div>
            )}
            {!isLoading && !generatedRPM && (
                <div className="flex flex-col justify-center items-center h-full bg-white p-6 rounded-lg shadow-lg text-center">
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                     <h3 className="text-xl font-semibold mt-4 text-slate-700">Hasil RPM Akan Tampil di Sini</h3>
                     <p className="text-slate-500 mt-2">Isi formulir di sebelah kiri dan klik "Generate RPM" untuk memulai.</p>
                </div>
            )}
            {generatedRPM && (
                <div className="bg-white p-6 rounded-lg shadow-lg">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
                        <h2 className="text-2xl font-semibold">Hasil Rencana Pembelajaran Mendalam</h2>
                        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                            <button onClick={() => handleCopyAndOpen('rpm-output-content')} className="flex-grow bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors duration-300 whitespace-nowrap">
                               Salin & Buka di Google Dokumen
                            </button>
                             <button onClick={() => handleExportToWord('rpm-output', 'RPM')} className="flex-grow bg-sky-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 transition-colors duration-300 whitespace-nowrap">
                               Ekspor ke Word (.docx)
                            </button>
                        </div>
                    </div>
                     {copySuccess && <p className="text-green-600 bg-green-100 p-2 rounded-md text-sm mb-4">{copySuccess}</p>}
                     {exportError && <p className="text-red-500 bg-red-100 p-2 rounded-md text-sm mb-4">{exportError}</p>}
                    <div id="rpm-output" className="prose max-w-none">
                       <div id="rpm-output-content" dangerouslySetInnerHTML={{ __html: generatedRPM }} />
                       <div style={{marginTop: '40px', width: '100%', fontFamily: 'sans-serif', fontSize: '14px', pageBreakInside: 'avoid'}}>
                            <div style={{float: 'left', width: '45%', textAlign: 'center'}}>
                                <p>Mengetahui,</p>
                                <p>Kepala Sekolah</p>
                                <br/><br/><br/><br/>
                                <p style={{fontWeight: 'bold', textDecoration: 'underline'}}>{formData.principalName}</p>
                                <p>NIP. {formData.principalNip}</p>
                            </div>
                            <div style={{float: 'right', width: '45%', textAlign: 'center'}}>
                                <p>&nbsp;</p>
                                <p>Guru Mata Pelajaran</p>
                                <br/><br/><br/><br/>
                                <p style={{fontWeight: 'bold', textDecoration: 'underline'}}>{formData.teacherName}</p>
                                <p>NIP. {formData.teacherNip}</p>
                            </div>
                            <div style={{clear: 'both'}}></div>
                       </div>
                    </div>

                    {/* Additional Documents Section */}
                    <div className="mt-10 pt-6 border-t">
                         <h3 className="text-xl font-semibold mb-4">Buat Perangkat Ajar Tambahan</h3>
                         <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {[ "Program Tahunan", "Program Semester", "KTTP", "LKPD", "KOSP", "Jurnal Harian", "Penilaian Harian", "Analisa Alokasi Waktu",].map(docType => (
                                <button key={docType} onClick={() => handleGenerateAdditionalDoc(docType)} className="flex items-center justify-center gap-2 text-sm bg-slate-100 text-slate-700 font-semibold py-2 px-3 rounded-lg hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-300">
                                    <AiIcon small />
                                    {docType}
                                </button>
                            ))}
                         </div>
                    </div>

                </div>
            )}
        </div>
      </main>
      
      {/* Modal for additional documents */}
      {isModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
              <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                  <div className="flex justify-between items-center p-4 border-b">
                      <h3 className="text-xl font-semibold">{modalTitle}</h3>
                      <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">&times;</button>
                  </div>
                  <div className="p-6 overflow-y-auto">
                      {isSecondaryLoading ? (
                          <div className="text-center py-10">
                              <svg className="animate-spin h-8 w-8 text-blue-600 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="to 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                              <p className="mt-3 text-slate-600">AI sedang mempersiapkan {modalTitle}...</p>
                          </div>
                      ) : (
                        <div id="modal-content" className="prose max-w-none" dangerouslySetInnerHTML={{ __html: modalContent }} />
                      )}
                  </div>
                  {!isSecondaryLoading && modalContent && (
                    <div className="p-4 border-t flex flex-col sm:flex-row justify-end gap-2 bg-slate-50 rounded-b-lg">
                         <button onClick={() => handleCopyAndOpen('modal-content')} className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 text-sm">Salin & Buka di Google Docs</button>
                         <button onClick={() => handleExportToWord('modal-content', modalTitle)} className="bg-sky-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-sky-700 text-sm">Ekspor ke Word</button>
                    </div>
                  )}
              </div>
          </div>
      )}

    </div>
  );
};


// Reusable Components
const AiIcon: React.FC<{ small?: boolean }> = ({ small = false }) => (
    <span title="Dibuat dengan bantuan AI">
        <svg xmlns="http://www.w3.org/2000/svg" className={`${small ? 'h-4 w-4' : 'h-5 w-5'} inline-block text-blue-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
    </span>
);

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label: string;
    error?: string;
}
const InputField: React.FC<InputFieldProps> = ({ label, name, error, ...props }) => (
    <div>
        <label htmlFor={name} className="block text-sm font-medium text-slate-700">{label}</label>
        <input id={name} name={name} {...props} className={`mt-1 block w-full px-3 py-2 bg-white border rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm ${error ? 'border-red-500' : 'border-slate-300'}`} />
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
);

interface TextareaFieldProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label: string;
    showAiIcon?: boolean;
    error?: string;
}
const TextareaField: React.FC<TextareaFieldProps> = ({ label, name, showAiIcon, error, ...props }) => (
    <div>
        <label htmlFor={name} className="flex items-center text-sm font-medium text-slate-700">
            {label}
            {showAiIcon && <span className="ml-1.5"><AiIcon small/></span>}
        </label>
        <textarea id={name} name={name} rows={3} {...props} className={`mt-1 block w-full px-3 py-2 bg-white border rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm ${error ? 'border-red-500' : 'border-slate-300'}`} />
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
);

interface SelectFieldProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label: string;
    options: { value: string; label: string }[];
    hideLabel?: boolean;
    error?: string;
}
const SelectField: React.FC<SelectFieldProps> = ({ label, name, options, hideLabel=false, error, ...props }) => (
    <div>
        <label htmlFor={name} className={`block text-sm font-medium text-slate-700 ${hideLabel ? 'sr-only' : ''}`}>{label}</label>
        <select id={name} name={name} {...props} className={`mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md ${error ? 'border-red-500' : 'border-slate-300'}`}>
            <option value="" disabled>Pilih salah satu...</option>
            {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>
         {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
);

interface CheckboxProps {
    label: string;
    checked: boolean;
    onChange: () => void;
}
const Checkbox: React.FC<CheckboxProps> = ({ label, checked, onChange }) => (
    <label className="flex items-center space-x-2 text-sm text-slate-700 cursor-pointer">
        <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"/>
        <span>{label}</span>
    </label>
);

export default App;
