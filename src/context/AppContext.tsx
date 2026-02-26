/* eslint-disable react-refresh/only-export-components */
import { createContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import type { AppData, Supplier, NotaFiscal, Reel } from '../types';
import { loadData, saveData } from '../db/storage';
import { generateUUID } from '../utils/idGenerator';

interface AppContextType {
    data: AppData;
    addSupplier: (supplier: Omit<Supplier, 'id' | 'createdAt'>) => void;
    updateSupplier: (id: string, updates: Partial<Supplier>) => void;
    deleteSupplier: (id: string) => void;
    addReceiving: (nf: Omit<NotaFiscal, 'id' | 'createdAt' | 'reelIds'>, reels: Omit<Reel, 'id' | 'createdAt' | 'supplierId' | 'nfId' | 'nfNumber' | 'uvpacId'>[]) => void;
    updateReelStatus: (id: string, status: Reel['status'], remainingMeters?: number) => void;
    updateNotaFiscal: (id: string, updates: Partial<NotaFiscal>) => void;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
    const [data, setData] = useState<AppData>(loadData());

    useEffect(() => {
        saveData(data);
    }, [data]);

    const addSupplier = (supplier: Omit<Supplier, 'id' | 'createdAt'>) => {
        const newSupplier: Supplier = {
            ...supplier,
            id: generateUUID(),
            createdAt: new Date().toISOString()
        };
        setData(prev => ({
            ...prev,
            suppliers: [...prev.suppliers, newSupplier]
        }));
    };

    const updateSupplier = (id: string, updates: Partial<Supplier>) => {
        setData(prev => ({
            ...prev,
            suppliers: prev.suppliers.map(s => s.id === id ? { ...s, ...updates } : s)
        }));
    };

    const deleteSupplier = (id: string) => {
        setData(prev => ({
            ...prev,
            suppliers: prev.suppliers.filter(s => s.id !== id),
        }));
    };

    const addReceiving = (
        nf: Omit<NotaFiscal, 'id' | 'createdAt' | 'reelIds'>,
        reelsData: Omit<Reel, 'id' | 'createdAt' | 'supplierId' | 'nfId' | 'nfNumber' | 'uvpacId'>[]
    ) => {
        const nfId = generateUUID();
        const createdAt = new Date().toISOString();

        let currentUvpac = data.uvpacSequence;

        const newReels: Reel[] = reelsData.map(r => {
            currentUvpac += 1;
            return {
                ...r,
                id: generateUUID(),
                uvpacId: currentUvpac,
                supplierId: nf.supplierId,
                nfId,
                nfNumber: nf.number,
                createdAt
            };
        });

        const newNf: NotaFiscal = {
            ...nf,
            id: nfId,
            reelIds: newReels.map(r => r.id),
            createdAt
        };

        setData(prev => ({
            ...prev,
            notasFiscais: [...prev.notasFiscais, newNf],
            reels: [...prev.reels, ...newReels],
            uvpacSequence: currentUvpac
        }));
    };

    const updateReelStatus = (id: string, status: Reel['status'], remainingMeters?: number) => {
        setData(prev => ({
            ...prev,
            reels: prev.reels.map(r => {
                if (r.id === id) {
                    return { ...r, status, remainingMeters: remainingMeters !== undefined ? remainingMeters : r.remainingMeters };
                }
                return r;
            })
        }));
    };

    const updateNotaFiscal = (id: string, updates: Partial<NotaFiscal>) => {
        setData(prev => ({
            ...prev,
            notasFiscais: prev.notasFiscais.map(nf => nf.id === id ? { ...nf, ...updates } : nf)
        }));
    };

    return (
        <AppContext.Provider value={{
            data,
            addSupplier,
            updateSupplier,
            deleteSupplier,
            addReceiving,
            updateReelStatus,
            updateNotaFiscal
        }}>
            {children}
        </AppContext.Provider>
    );
}
