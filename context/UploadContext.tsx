import React, {createContext, useContext, useState, ReactNode, useCallback} from 'react';

export interface UploadingItem {
    id: string;
    uri: string;
}

interface UploadContextType {
    uploadQueue: UploadingItem[];
    addUpload: (uri: string) => string;
    removeUpload: (id: string) => void;
    isUploading: boolean;
}

const UploadContext = createContext<UploadContextType | undefined>(undefined);

export function UploadProvider({children}: { children: ReactNode }) {
    const [uploadQueue, setUploadQueue] = useState<UploadingItem[]>([]);

    const addUpload = useCallback((uri: string) => {
        const id = Date.now().toString() + Math.random().toString(36).substring(7);
        setUploadQueue(prev => [{id, uri}, ...prev]);
        return id;
    }, []);

    const removeUpload = useCallback((id: string) => {
        setUploadQueue(prev => prev.filter(item => item.id !== id));
    }, []);

    const isUploading = uploadQueue.length > 0;

    return (
        <UploadContext.Provider value={{
            uploadQueue,
            addUpload,
            removeUpload,
            isUploading
        }}>
            {children}
        </UploadContext.Provider>
    );
}

export function useUpload() {
    const context = useContext(UploadContext);
    if (context === undefined) {
        throw new Error('useUpload must be used within an UploadProvider');
    }
    return context;
}