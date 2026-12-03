export interface DemoShopRecord {
  id: string;
  ownerId: string;
  slug: string;
  tradeName: string;
  legalName: string;
  logoUrl: string | null;
  coverImageUrl: string | null;
  description: string | null;
  phone: string;
  email: string;
  address: string;
  city: string;
  country: string;
  deliveryZones: string | null;
  contactPerson: string;
  verificationInfo: string | null;
  status: string;
  createdAt: string;
}

export interface DemoListingRecord {
  id: string;
  shopId: string;
  sku: string;
  title: string;
  category: string;
  species: string;
  unit: string;
  availableQty: number;
  price: number;
  status: string;
  images: string[];
}

interface DemoStore {
  shopsByOwner: Map<string, DemoShopRecord>;
  listingsByShop: Map<string, DemoListingRecord[]>;
}

const g = globalThis as unknown as { __lwDemoStore?: DemoStore };

export const demoStore: DemoStore =
  g.__lwDemoStore ??
  (g.__lwDemoStore = {
    shopsByOwner: new Map<string, DemoShopRecord>(),
    listingsByShop: new Map<string, DemoListingRecord[]>(),
  });
