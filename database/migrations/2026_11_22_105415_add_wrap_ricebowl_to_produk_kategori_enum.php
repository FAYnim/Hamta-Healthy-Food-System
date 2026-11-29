<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'], true)) {
            DB::statement("ALTER TABLE produk MODIFY COLUMN kategori ENUM('Salad', 'Sandwich', 'Wrap', 'Juice', 'RiceBowl') NOT NULL");
        }
    }

    public function down(): void
    {
        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'], true)) {
            DB::statement("ALTER TABLE produk MODIFY COLUMN kategori ENUM('Salad', 'Sandwich', 'Juice') NOT NULL");
        }
    }
};
