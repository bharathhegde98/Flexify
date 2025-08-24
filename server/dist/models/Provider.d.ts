import mongoose, { Document, Types } from "mongoose";
export interface ProviderDocument extends Document {
    userId: Types.ObjectId;
    category: string;
    description?: string;
    location: {
        type: "Point";
        coordinates: [number, number];
    };
    verified: boolean;
    idDocumentUrl?: string;
    phoneVerified: boolean;
    rating?: number;
    available: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export declare const ProviderModel: mongoose.Model<ProviderDocument, {}, {}, {}, mongoose.Document<unknown, {}, ProviderDocument, {}, {}> & ProviderDocument & Required<{
    _id: unknown;
}> & {
    __v: number;
}, any>;
//# sourceMappingURL=Provider.d.ts.map