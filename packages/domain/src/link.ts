export interface Link {
  code: string;
  createdAt: Date;
  managerCode: string;
  opens: bigint;
  targetUrl: string;
  isDeleted: boolean;
}

export interface CreateLinkRecord {
  code: string;
  managerCode: string;
  targetUrl: string;
}

export interface LinkRepository {
  create(link: CreateLinkRecord): Promise<Link | undefined>;
  findByCode(
    code: string,
    options?: { includeDeleted?: boolean },
  ): Promise<Link | undefined>;
  softDelete(code: string, cachedOpens?: bigint): Promise<boolean>;
}

export interface LinkCache {
  findTargetAndCount(
    code: string,
  ): Promise<{ targetUrl: string } | { missedAt: number }>;
  repairAndCount(link: Link, missedAt: number): Promise<boolean>;
  set(link: Link): Promise<void>;
  getOpens(code: string): Promise<bigint | undefined>;
  invalidateDeletedLink(code: string): Promise<void>;
}
