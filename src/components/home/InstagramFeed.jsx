import React from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectCoverflow, Pagination } from "swiper/modules";
import { Instagram } from "lucide-react";
import { STORE_INFO } from "../../config/storeInfo";
import { products } from "../../services/mockData"; // Using product images as placeholders
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/pagination";
import "./InstagramFeed.css";

// Galeria com fotos do cardápio (não são publicações reais do Instagram)
const feedImages = products.slice(0, 8);

const InstagramFeed = () => {
  return (
    <section className="instagram-section">
      <div className="instagram-header">
        <div className="insta-icon-wrapper">
          <Instagram size={32} />
        </div>
        <div className="insta-title">
          <h2>Siga-nos no Instagram</h2>
          <a
            href={STORE_INFO.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="insta-handle"
          >
            {STORE_INFO.instagramHandle}
          </a>
        </div>
      </div>

      <Swiper
        effect={"coverflow"}
        grabCursor={true}
        centeredSlides={true}
        slidesPerView={"auto"}
        coverflowEffect={{
          rotate: 0,
          stretch: 0,
          depth: 100,
          modifier: 2.5,
          slideShadows: false,
        }}
        autoplay={{
          delay: 2500,
          disableOnInteraction: false,
        }}
        pagination={true}
        modules={[EffectCoverflow, Pagination, Autoplay]}
        className="instagram-swiper"
      >
        {feedImages.map((item) => (
          <SwiperSlide key={item.id} className="insta-slide">
            <div className="insta-card">
              <img src={item.image} alt={item.name} />
            </div>
          </SwiperSlide>
        ))}
      </Swiper>

      <div className="insta-footer">
        <a
          href={STORE_INFO.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-insta-follow"
        >
          Ver Perfil Completo
        </a>
      </div>
    </section>
  );
};

export default InstagramFeed;
