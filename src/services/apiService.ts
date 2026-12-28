import { apiRequest } from '../api/client'
import type { Business, BusinessUser, Category, Invitation, Order, Product, SubCategory, UserRole } from '../types'

export interface LoginResponse {
  token?: string
  message?: string
  multipleBusinesses?: boolean
  businesses?: Array<{ business_id: string; business_name: string }>
}

export interface ApiEnvelope<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface User {
  user_id: string
  name: string
  email: string
  business_id?: string
}

export interface CreatedUser {
  user_id: string
  name: string
  email: string
  phone: string
}

type ProductSortField = "name" | "price" | "rating";
type SortDirection = "asc" | "desc";

type GetExploreProductsParams = {
  page: number;
  pageSize: number;
  category?: string;
  business?: string;
  name?: string;
  minPrice?: string;
  maxPrice?: string;
  rating?: string;
  available?: string;
  sortBy?: ProductSortField;
  sortOrder?: SortDirection;  
};

type GetExploreBusinessesParams = {
  page: number;
  pageSize: number;
  category?: string;
  businessId?: string;
  name?: string;
  rating?: string;
  sortBy?: "name" | "rating";
  sortOrder?: SortDirection;
};

function normalizeOrderStatus(status: Order['status']): Order['status'] {
  if (status === 'IN_PROGRESS' || status === 'READY') {
    return 'ACCEPTED'
  }

  return status
}

export const apiService = {
  async login(email: string, password: string) {
    return apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },

  async getCurrentUser() {
    return apiRequest<User>('/auth/me')
  },  

  async businessLogin(email: string, password: string, businessId?: string) {
    return apiRequest<LoginResponse>('/auth/business-login', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        ...(businessId ? { business_id: businessId } : {}),
      }),
    })
  },

  async getProductsByBusiness(businessId: string) {
    return apiRequest<Product[]>(`/products/business/${businessId}`)
  },

  async getProducts() {
    return apiRequest<ApiEnvelope<Product>>('/products')
  },

  async getExploreProducts(params?: GetExploreProductsParams) {
    if (!params) {
      params = {
        page: 1,
        pageSize: 20,
      }
    }
    const urlParams = new URLSearchParams(params as any).toString();
    return apiRequest<ApiEnvelope<Product>>('/products/explore?' + urlParams)
  },

  async createProduct(payload: Partial<Product> & { business_id?: string }) {
    return apiRequest<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async updateProduct(productId: string, payload: Partial<Product>) {
    return apiRequest<Product>(`/products/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  async getOrders(params?: {
    page?: number;
    pageSize?: number;
    status?: Order["status"];
    sort?: "asc" | "desc";
  }) {
    const query = new URLSearchParams();

    if (params?.page) query.set("page", String(params.page));
    if (params?.pageSize) query.set("pageSize", String(params.pageSize));
    if (params?.status) query.set("status", params.status);
    if (params?.sort) query.set("sort", params.sort);

    const queryString = query.toString();

    return apiRequest<ApiEnvelope<Order>>(
      `/orders${queryString ? `?${queryString}` : ""}`
    );
  },

  async getOrdersByUser() {
    return apiRequest<Order[]>('/orders/user')
  },

  async getMyOrders() {
    return apiRequest<Order[]>('/orders/user')
  },

  async createOrder(payload: { businessId: string; items: Array<{ productId: string; quantity: number }> }) {
    return apiRequest<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async updateOrderStatus(orderId: string, status: Order['status']) {
    return apiRequest<Order>(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: normalizeOrderStatus(status) }),
    })
  },

  async createUser(payload: { name: string; email: string; phone: string; password: string }) {
    return apiRequest<CreatedUser>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async getInvitations() {
    return apiRequest<Invitation[]>('/invitations')
  },

  async inviteUser(payload: { email: string; role: string }) {
    return apiRequest<{ message: string }>('/business/invite-user', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async getBusinesses() {
    return apiRequest<ApiEnvelope<Business>>('/business')
  },

  async getExploreBusinesses(params?: GetExploreBusinessesParams) {
    const query = params ?? { page: 1, pageSize: 20 }
    const urlParams = new URLSearchParams(query as any).toString()
    return apiRequest<ApiEnvelope<Business>>('/business/explore?' + urlParams)
  },
  
  async checkBusinessRegistrationEmail(email: string) {
    return apiRequest<{ exists: boolean }>(`/business/check-user?email=${encodeURIComponent(email)}`)
  },
  
  async registerBusiness(payload: {
    user: { email: string; name?: string; phone?: string; password?: string }
    business: { name: string; email: string; mobile: string; address?: string; latitude?: string; longitude?: string }
  }) {
    return apiRequest<{ business: string }>('/business/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async getBusinessById(businessId: string) {
    return apiRequest<Business>(`/business/${businessId}`)
  },

  async uploadBusinessImage(businessId: string, kind: 'logo' | 'banner', file: File) {
    const formData = new FormData()
    formData.append('image', file)
    return apiRequest<{ kind: string; url: string }>(`/business/${businessId}/images/${kind}`, {
      method: 'POST',
      body: formData,
    })
  },

  async uploadMenuPage(businessId: string, page: number, file: File) {
    const formData = new FormData()
    formData.append('image', file)
    return apiRequest<{ kind: string; page: number; url: string }>(`/business/${businessId}/images/menu/${page}`, {
      method: 'POST',
      body: formData,
    })
  },

  async deleteBusinessImage(businessId: string, kind: 'logo' | 'banner' | 'menu', page?: number) {
    const suffix = kind === 'menu' && page ? `/menu/${page}` : `/${kind}`
    return apiRequest<{ kind: string }>(`/business/${businessId}/images${suffix}`, {
      method: 'DELETE',
    })
  },

  async getCategories() {
    return apiRequest<Category[]>('/categories')
  },

  async getSubCategories(subCategoryId: string) {
    return apiRequest<SubCategory[]>(`/categories/subcategory/${subCategoryId}`)
  },

  async getSubCategoriesByCategory(categoryId: string) {
    return apiRequest<SubCategory[]>(`/categories/${categoryId}`)
  },

  async getBusinessUsers() {
    return apiRequest<BusinessUser[]>('/business/users')
  },

  async updateBusinessUserRole(businessUserId: string, role: UserRole) {
    return apiRequest<BusinessUser[]>(`/business/users/${businessUserId}`, {
        method: 'PATCH',
        body: JSON.stringify({role: role})
      }
    )
  },

  async getAllInvitations() {
    return apiRequest<Invitation[]>('/invitations')
  },

}
