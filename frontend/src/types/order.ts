import type { OrderStatus, OrderType } from './common';
import type { UserSummary } from './user';

export interface OrderItemDto {
  id: number;
  itemName: string;
  code: string | null;
  dosage: string | null;
  route: string | null;
  frequency: string | null;
  duration: string | null;
  quantity: number | null;
  instructions: string | null;
}

export interface OrderItemPayload {
  itemName: string;
  code?: string;
  dosage?: string;
  route?: string;
  frequency?: string;
  duration?: string;
  quantity?: number | null;
  instructions?: string;
}

export interface OrderDto {
  id: number;
  orderType: OrderType;
  status: OrderStatus;
  description: string;
  createdAt: string;
  authorizedAt: string | null;
  expiresAt: string | null;
  deliveredAt: string | null;
  rejectionReason: string | null;
  deliveryNotes: string | null;
  sourceAppointmentId: number | null;
  items: OrderItemDto[];
  doctor: UserSummary;
  patient: UserSummary;
  authorizedBy: UserSummary | null;
}

export interface PatientAuthorizationsResponse {
  authorizedOrders: OrderDto[];
  requestingOrders: OrderDto[];
  pendingOrders: OrderDto[];
  completedOrders: OrderDto[];
  rejectedOrders: OrderDto[];
}

export interface PatientMedicinesResponse {
  authorizedOrders: OrderDto[];
  inDeliveryOrders: OrderDto[];
  completedOrders: OrderDto[];
}

export interface CreateOrderPayload {
  orderType: OrderType;
  description: string;
  sendDirectlyToAuthorization?: boolean;
  items?: OrderItemPayload[];
}
