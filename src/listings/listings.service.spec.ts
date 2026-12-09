import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service';
import { ListingsService } from './listings.service';

describe('ListingsService', () => {
  let service: ListingsService;
  let prisma: {
    user: { findUnique: ReturnType<typeof vi.fn> };
    surplusListing: {
      create: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(() => {
    prisma = {
      user: { findUnique: vi.fn() },
      surplusListing: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
      },
    };
    service = new ListingsService(prisma as unknown as PrismaService);
  });

  it('creates a listing for an authorized donor', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'donor-1', role: 'DONOR' });
    prisma.surplusListing.create.mockResolvedValue({ id: 'listing-1' });

    await service.create({
      donorId: 'donor-1',
      title: 'Fresh vegetables',
      description: 'Community surplus',
      category: 'Vegetables',
      totalQuantity: 10,
      unit: 'kg',
      expiresAt: '2030-01-02T12:00:00.000Z',
      pickupStart: '2030-01-01T10:00:00.000Z',
      pickupEnd: '2030-01-01T12:00:00.000Z',
    });

    expect(prisma.surplusListing.create).toHaveBeenCalledOnce();
  });

  it('rejects a recipient creating a listing', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'recipient-1', role: 'RECIPIENT' });

    await expect(
      service.create({
        donorId: 'recipient-1',
        title: 'Fresh bread',
        category: 'Bakery',
        totalQuantity: 5,
        unit: 'items',
        expiresAt: '2030-01-02T12:00:00.000Z',
        pickupStart: '2030-01-01T10:00:00.000Z',
        pickupEnd: '2030-01-01T12:00:00.000Z',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws when the donor does not exist', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.create({
        donorId: 'missing',
        title: 'Fresh bread',
        category: 'Bakery',
        totalQuantity: 5,
        unit: 'items',
        expiresAt: '2030-01-02T12:00:00.000Z',
        pickupStart: '2030-01-01T10:00:00.000Z',
        pickupEnd: '2030-01-01T12:00:00.000Z',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('hides expired listings from the public listing feed', async () => {
    prisma.surplusListing.findMany.mockResolvedValue([]);

    await service.findAll();

    expect(prisma.surplusListing.findMany).toHaveBeenCalledWith({
      where: { status: { not: 'EXPIRED' } },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('removes a listing for its donor without deleting its history', async () => {
    prisma.surplusListing.findUnique.mockResolvedValue({
      id: 'listing-1',
      donorId: 'donor-1',
    });
    prisma.surplusListing.update.mockResolvedValue({
      id: 'listing-1',
      status: 'EXPIRED',
    });

    await service.remove('listing-1', 'donor-1');

    expect(prisma.surplusListing.update).toHaveBeenCalledWith({
      where: { id: 'listing-1' },
      data: { status: 'EXPIRED' },
    });
  });

  it('prevents a donor from removing another donor’s listing', async () => {
    prisma.surplusListing.findUnique.mockResolvedValue({
      id: 'listing-1',
      donorId: 'donor-1',
    });

    await expect(service.remove('listing-1', 'donor-2')).rejects.toThrow(
      ForbiddenException,
    );
    expect(prisma.surplusListing.update).not.toHaveBeenCalled();
  });

  it('rejects removal when the listing does not exist', async () => {
    prisma.surplusListing.findUnique.mockResolvedValue(null);

    await expect(service.remove('missing', 'donor-1')).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.surplusListing.update).not.toHaveBeenCalled();
  });

  it('does not expose removed listings by id', async () => {
    prisma.surplusListing.findUnique.mockResolvedValue({
      id: 'listing-1',
      status: 'EXPIRED',
    });

    await expect(service.findOne('listing-1')).rejects.toThrow(NotFoundException);
  });
});
