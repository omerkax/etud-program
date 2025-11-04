"use client";

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Type definitions for our state
interface ParcelData {
  parcelId: string;
  geojson: any;
  area_m2: number;
  perimeter_m: number;
}
interface FrontageData {
  frontages: { edgeKey: string; tag: string; }[];
}
interface BuildableData {
  buildableGeoJSON: any;
  area_m2: number;
  perimeter_m: number;
  tia_m2: number;
  taks_footprint_max_m2?: number;
}

const Step2Map = dynamic(() => import('@/components/Step2Map').then(mod => mod.Step2Map), { ssr: false, loading: () => <p>Harita Yükleniyor...</p> });
const Step5Preview = dynamic(() => import('@/components/Step5Preview').then(mod => mod.Step5Preview), { ssr: false, loading: () => <p>Önizleme Yükleniyor...</p> });

const steps = [
  { id: 1, title: 'JSON Yükle' }, { id: 2, title: 'Parsel Harita' }, { id: 3, title: 'Cepheleri Etiketle' },
  { id: 4, title: 'Çekme Değerleri' }, { id: 5, title: 'İnşa Edilebilir Önizleme' }, { id: 6, title: 'Kat/Birim Kuralları' },
  { id: 7, title: 'Çözücü' }, { id: 8, title: 'Plan Editörü' }, { id: 9, title: '2.5D & Render' }, { id: 10, title: 'Dışa Aktar' },
];

const Step1Upload = ({ onUploadSuccess }: { onUploadSuccess: (data: ParcelData) => void }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) { setSelectedFile(event.target.files[0]); setError(null); }
  };
  const handleUpload = async () => {
    if (!selectedFile) { setError('Lütfen bir dosya seçin.'); return; }
    setIsLoading(true); setError(null);
    const reader = new FileReader();
    reader.readAsText(selectedFile, 'UTF-8');
    reader.onload = async (evt) => {
      try {
        const fileContent = evt.target?.result;
        if (typeof fileContent !== 'string') throw new Error('Dosya okunamadı.');
        const jsonData = JSON.parse(fileContent);
        const response = await fetch('/api/parcel/upload', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tkgm: jsonData }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || `API Hatası`);
        onUploadSuccess(result);
      } catch (err) { setError((err as Error).message || 'Bir hata oluştu.'); }
      finally { setIsLoading(false); }
    };
    reader.onerror = () => { setError('Dosya okunurken bir hata oluştu.'); setIsLoading(false); }
  };
  return (
    <Card className="w-full max-w-lg">
      <CardHeader><CardTitle>Adım 1: TKGM JSON Yükle</CardTitle><CardDescription>...</CardDescription></CardHeader>
      <CardContent>
        <Input type="file" accept=".json" onChange={handleFileChange} />
        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
      </CardContent>
      <CardFooter><Button onClick={handleUpload} disabled={isLoading || !selectedFile}>{isLoading ? 'Yükleniyor...' : 'Yükle'}</Button></CardFooter>
    </Card>
  );
};

const Step3Setbacks = ({ parcelData, frontageData, onNextStep }: { parcelData: ParcelData; frontageData: FrontageData; onNextStep: (data: BuildableData) => void }) => {
    const [setbacks, setSetbacks] = useState<Record<string, string>>({});
    const [zoning, setZoning] = useState({ emsal: 1.4, taks: 0.4 });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    useState(() => {
        const initialSetbacks = frontageData.frontages.reduce((acc, f) => {
            acc[f.edgeKey] = f.tag === 'rear' ? '5' : '3'; return acc;
        }, {} as Record<string, string>);
        setSetbacks(initialSetbacks);
    });
    const handleChange = (type: 'setback' | 'zoning', key: string, value: string) => {
        if (type === 'setback') setSetbacks(p => ({ ...p, [key]: value }));
        if (type === 'zoning') setZoning(p => ({ ...p, [key]: parseFloat(value) || 0 }));
    };
    const handleCalculate = async () => {
        setIsLoading(true); setError(null);
        const payload = {
            parcelId: parcelData.parcelId,
            frontages: frontageData.frontages.map(f => ({ ...f, setback: setbacks[f.edgeKey] || '0' })),
            zoning,
        };
        try {
            const response = await fetch('/api/parcel/buildable', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Hesaplama başarısız.');
            onNextStep(result);
        } catch (err) { setError((err as Error).message); }
        finally { setIsLoading(false); }
    };
    return (
      <Card className="w-full max-w-2xl">
          <CardHeader><CardTitle>Adım 3 & 4: Çekme Değerleri ve İmar</CardTitle></CardHeader>
          <CardContent className="space-y-4">
              <div>
                  <h3 className="font-semibold mb-2">Çekme Değerleri (m)</h3>
                  <div className="grid grid-cols-2 gap-4">
                      {frontageData?.frontages.map(f => (
                          <div key={f.edgeKey}><label>Kenar {f.edgeKey} ({f.tag})</label><Input value={setbacks[f.edgeKey] || ''} onChange={(e) => handleChange('setback', f.edgeKey, e.target.value)} /></div>
                      ))}
                  </div>
              </div>
              <div>
                  <h3 className="font-semibold mb-2">İmar Bilgileri</h3>
                  <div className="grid grid-cols-2 gap-4">
                       <div><label>Emsal (E)</label><Input type="number" value={zoning.emsal} onChange={(e) => handleChange('zoning', 'emsal', e.target.value)} /></div>
                       <div><label>TAKS</label><Input type="number" value={zoning.taks} onChange={(e) => handleChange('zoning', 'taks', e.target.value)} /></div>
                  </div>
              </div>
          </CardContent>
          <CardFooter className="flex justify-between">
              {error && <p className="text-red-500">{error}</p>}
              <Button onClick={handleCalculate} disabled={isLoading}>{isLoading ? 'Hesaplanıyor...' : 'Hesapla'}</Button>
          </CardFooter>
      </Card>
    );
};

export default function HomePage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [parcelData, setParcelData] = useState<ParcelData | null>(null);
  const [frontageData, setFrontageData] = useState<FrontageData | null>(null);
  const [buildableData, setBuildableData] = useState<BuildableData | null>(null);

  const handleUploadSuccess = (data: ParcelData) => { setParcelData(data); setCurrentStep(2); };
  const handleMapStepComplete = (data: FrontageData) => { setFrontageData(data); setCurrentStep(3); };
  const handleSetbacksComplete = (data: BuildableData) => { setBuildableData(data); setCurrentStep(5); };

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1: return <Step1Upload onUploadSuccess={handleUploadSuccess} />;
      case 2: return parcelData ? <Step2Map parcelData={parcelData} onNextStep={handleMapStepComplete} /> : null;
      case 3: case 4: return parcelData && frontageData ? <Step3Setbacks parcelData={parcelData} frontageData={frontageData} onNextStep={handleSetbacksComplete} /> : null;
      case 5: return parcelData && buildableData ? <Step5Preview parcelData={parcelData} buildableData={buildableData} onNextStep={() => setCurrentStep(6)} /> : null;
      default: return <div>Adım {currentStep}</div>;
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-gray-50">
      <div className="w-full max-w-5xl">
        <div className="flex justify-between mb-8">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= step.id ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>{step.id}</div>
              <p className={`ml-2 ${currentStep >= step.id ? 'text-blue-600 font-semibold' : 'text-gray-500'}`}>{step.title}</p>
              {index < steps.length - 1 && (<div className="w-16 h-0.5 bg-gray-200 mx-2"></div>)}
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-center">{renderCurrentStep()}</div>
      </div>
    </main>
  );
}
