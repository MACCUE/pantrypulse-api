import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReservationStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { ReservationsService } from './reservations.service';

describe('ReservationsService', () => {
  let service: ReservationsService;
  let tx: {
    reservation: {
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    impactLog: {
      create: ReturnType<typeof vi.fn>;
    };
  };
  let prisma: {
    $transaction: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    tx = {
      reservation: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      impactLog: {
        create: vi.fn(),
      },
    };

    prisma = {
      $transaction: vi.fn((cb: (transactionClient: typeof tx) => unknown) => cb(tx)),
    };

    service = new ReservationsService(prisma as unknown as PrismaService);
  });

  it('completes a valid reservation and creates an impact log', async () => {
    tx.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      listingId: 'listing-1',
      pickupCode: 'ABC123',
      quantityClaimed: 4,
      status: ReservationStatus.RESERVED,
      listing: { id: 'listing-1' },
    });

    const completedReservation = {
      id: 'res-1',
      listingId: 'listing-1',
      pickupCode: 'ABC123',
      quantityClaimed: 4,
      status: ReservationStatus.PICKED_UP,
    };
    tx.reservation.update.mockResolvedValue(completedReservation);
    tx.impactLog.create.mockResolvedValue({ id: 'log-1' });

    const result = await service.complete('res-1', 'ABC123');

    expect(result).toEqual(completedReservation);
    expect(tx.impactLog.create).toHaveBeenCalledWith({
      data: {
        listingId: 'listing-1',
        reservationId: 'res-1',
        estimatedMealsEquiv: 8,
        estimatedKgSaved: 2,
      },
    });
  });

  it('throws NotFoundException if reservation does not exist', async () => {
    tx.reservation.findUnique.mockResolvedValue(null);

    await expect(service.complete('missing', 'ABC123')).rejects.toThrow(NotFoundException);
  });

  it('throws BadRequestException if pickup code is invalid', async () => {
    tx.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      pickupCode: 'ABC123',
      status: ReservationStatus.RESERVED,
    });

    await expect(service.complete('res-1', 'WRONG')).rejects.toThrow(BadRequestException);
  });

  it('throws BadRequestException if reservation is already PICKED_UP', async () => {
    tx.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      pickupCode: 'ABC123',
      status: ReservationStatus.PICKED_UP,
    });

    await expect(service.complete('res-1', 'ABC123')).rejects.toThrow(BadRequestException);
  });
});