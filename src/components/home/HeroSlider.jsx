import React from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Autoplay, EffectFade } from 'swiper/modules';
import { Link } from 'react-router-dom';
import { useProducts } from '../../contexts/ProductContext';
import { formatCurrency } from '../../utils/formatters';

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/effect-fade';
import './HeroSlider.css';

const HeroSlider = () => {
  // Usa o cardápio atual para refletir preços e exclusões feitos no painel
  const { products } = useProducts();
  const heroProducts = [
    19, // Combo Família Real
    10, // 10 em 1 Mega Combo
    16, // 5 em 1 Super Combo
    3,  // Galo Maluco
    12, // Balde p/ 5 Pessoas
    5,  // Rooster Classic
  ]
    .map(id => products.find(p => p.id === id))
    .filter(Boolean);

  if (heroProducts.length === 0) return null;

  return (
    <div className="hero-slider-container">
      <Swiper
        modules={[Pagination, Autoplay, EffectFade]}
        effect="fade"
        speed={1500} // Slower transition for smoothness
        fadeEffect={{ crossFade: true }} // Smooth crossfade
        spaceBetween={0}
        slidesPerView={1}
        pagination={{ clickable: true, dynamicBullets: true }}
        autoplay={{ delay: 5000, disableOnInteraction: false }}
        loop={true}
        className="hero-swiper"
      >
        {heroProducts.map((product) => (
            <SwiperSlide key={product.id}>
                <div className="hero-slide">
                    <div className="hero-content">
                        <span className="hero-badge">Destaque</span>
                        <h1>{product.name}</h1>
                        <p>{product.description}</p>
                        <div className="hero-cta-wrapper">
                            <Link to={`/produto/${product.id}`} className="btn-hero btn-order">
                                Peça Agora
                            </Link>
                            <span className="hero-price">{formatCurrency(product.price)}</span>
                        </div>
                    </div>
                    <div className="hero-image-wrapper">
                        <img src={product.image} alt={product.name} className="hero-img" />
                    </div>
                </div>
            </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
};

export default HeroSlider;
