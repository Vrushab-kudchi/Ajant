import type { DocumentRole, ShareRole, SourceType } from "@/db/schema";

export interface PublicUserDTO {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  createdAt: number;
}

export interface DocumentShareDTO {
  id: string;
  documentId: string;
  userId: string;
  role: ShareRole;
  createdAt: number;
  user: PublicUserDTO;
}

export interface DocumentListItemDTO {
  id: string;
  title: string;
  excerpt: string;
  sourceType: SourceType;
  sourceFilename: string | null;
  createdAt: number;
  updatedAt: number;
  ownerId: string;
  owner: PublicUserDTO;
  myRole: DocumentRole;
  collaboratorCount: number;
}

export interface DocumentDetailDTO {
  id: string;
  title: string;
  contentHtml: string;
  sourceType: SourceType;
  sourceFilename: string | null;
  createdAt: number;
  updatedAt: number;
  ownerId: string;
  owner: PublicUserDTO;
  myRole: DocumentRole;
  shares: DocumentShareDTO[];
  collaboratorCount: number;
}
