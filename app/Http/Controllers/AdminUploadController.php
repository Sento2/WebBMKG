<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminUploadController extends Controller
{
    /**
     * Upload gambar (misal: dari Rich Text Editor untuk konten berita)
     * dan kembalikan URL publiknya.
     */
    public function storeImage(Request $request): JsonResponse
    {
        $request->validate([
            'image' => ['required', 'image', 'mimes:jpeg,png,jpg,webp', 'extensions:jpeg,jpg,png,webp', 'max:5120'],
        ]);

        $pathFile = $request->file('image')->store('berita_images', 'public');

        return response()->json([
            'status' => 'success',
            'url' => asset('storage/'.$pathFile),
        ], 200);
    }
}
