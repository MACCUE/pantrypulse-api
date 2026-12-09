import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { CreateListingDto } from './dto/create-listing.dto';
import { ListingsService } from './listings.service';

@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Post()
  create(@Body() dto: CreateListingDto) {
    return this.listingsService.create(dto);
  }

  @Get()
  findAll() {
    return this.listingsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.listingsService.findOne(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Query('donorId') donorId: string) {
    return this.listingsService.remove(id, donorId);
  }
}