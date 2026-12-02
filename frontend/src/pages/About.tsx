export function About() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="font-serif text-4xl font-bold text-terracotta mb-4">Tentang RASA BANTEN</h1>
        <p className="text-lg text-gray-600 italic">"Melestarikan Rasa, Mengenalkan Budaya."</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm p-8 md:p-12 space-y-6 text-gray-700 leading-relaxed text-justify">
        <p>
          <strong>RASA BANTEN</strong> adalah sebuah platform katalog digital yang didedikasikan untuk mendokumentasikan, memperkenalkan, dan melestarikan kekayaan makanan serta kue tradisional khas Provinsi Banten.
        </p>
        <p>
          Kami percaya bahwa kuliner bukan sekadar makanan, melainkan bagian dari identitas budaya dan warisan leluhur yang harus dijaga. Melalui website ini, kami menyediakan informasi kuliner secara terstruktur, meliputi nama makanan, foto, deskripsi, sejarah, asal daerah, bahan-bahan, hingga cara pembuatannya.
        </p>
        <p>
          Website ini juga membuka pintu bagi masyarakat luas untuk berkontribusi. Jika kamu memiliki resep keluarga atau mengetahui kuliner khas Banten yang belum terdaftar, kamu bisa mendaftar sebagai kontributor dan mengajukan datanya untuk kami publikasikan.
        </p>
        
        <div className="bg-ivory p-6 rounded-xl border border-gold/30 mt-8">
          <h3 className="font-bold text-dark-brown mb-2">Tujuan Kami:</h3>
          <ul className="list-disc list-inside space-y-1">
            <li>Mendokumentasikan resep makanan dan kue khas Banten.</li>
            <li>Menyediakan katalog kuliner digital yang mudah diakses.</li>
            <li>Memberikan kesempatan kepada pengguna untuk berkontribusi.</li>
            <li>Menjadi media pelestarian budaya dan warisan kuliner daerah.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}