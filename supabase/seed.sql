-- Gerado por `npm run db:seed`. Não edite à mão.
-- Pode ser executado de novo: não sobrescreve o que foi alterado no painel.

insert into public.categories (id, name, position) values
  ('ofertas', 'Ofertas', 1),
  ('baldes', 'Baldes', 2),
  ('lanches', 'Lanches', 3),
  ('combos', 'Combos', 4),
  ('porcoes', 'Porções', 5),
  ('molhos', 'Molhos', 6),
  ('bebidas', 'Bebidas', 7),
  ('sobremesas', 'Sobremesas', 8),
  ('kids', 'Kids', 9)
on conflict (id) do nothing;

insert into public.products (id, name, description, price, original_price, category_id, is_best_seller) values
  (1, 'Tiras de Frango Extra Crocante!', 'A nossa Sugestão é você provar essa delicia!!! São 4 tiras de frango extra Crocante, com um tempero inconfundível da The Rooster! Haaa antes que eu me esqueça, você leva um Molho De brinde!!! Venha conferir...', 26.70, null, 'porcoes', true),
  (2, 'Balde pequeno + Molho Grátis', 'O nosso Frango é Crocante, sequinho e delicioso, ideal para degustar Sozinho! frango variados, + 1 molho. Eu comi e aprovei e você?', 58.70, null, 'baldes', true),
  (3, 'Combo Galo Maluco', '2 Lanches (50% off no 2º) + 1 Batata Ind. + 1 Refri Lata 350ml. (Serve até 2 pessoas)', 59.90, 77.90, 'ofertas', false),
  (4, 'Rooster Chicken', 'Pão selado na manteiga, maionese caseira, 2 filés de sassami crocante, queijo cheddar.', 33.50, null, 'lanches', false),
  (5, 'Rooster Classic', 'Pão selado, maionese de alho, 2 filés de sassami crocante, tomate e queijo cheddar.', 33.50, null, 'lanches', false),
  (6, 'Rooster Double', 'Tudo em dobro! Pão, maionese caseira, 2 sassamis, 2 cheddars, 2 bacons.', 35.50, null, 'lanches', false),
  (7, 'Combo 7 em 1 - Exclusivo', '2 lanches + 2 sassami + 1 batata frita + 1 refri 600ml + 1 molho.', 105.70, null, 'combos', false),
  (8, 'Combo 8 em 1', '2 lanches + 4 tiras de Frango + 2 molhos a sua escolha.', 89.70, null, 'combos', false),
  (9, '4 Lanches no Precinho', 'Você escolhe os seus 4 lanches favoritos!', 97.70, null, 'combos', false),
  (10, '10 em 1 - Famoso Mega Combo', '4 tiras de Sassami + 2 lanches + 2 refri 350ml + 1 Batata Frita + 1 molho.', 112.50, null, 'combos', false),
  (11, 'Balde p/ 3 Pessoas + 2 Molhos', 'Frango estilo Americano, crocante e suculento. Serve 3 pessoas. (Acompanha 2 molhos)', 85.70, null, 'baldes', false),
  (12, 'Balde p/ 5 Pessoas + 3 Molhos', 'Muita crocância! Serve 5 pessoas e leva 3 molhos de brinde.', 105.70, null, 'baldes', false),
  (13, 'Hamburguer Texas Rooster', 'Pão, molho, alface, frango, Catupiry, queijo cheddar e bacon.', 42.70, null, 'lanches', false),
  (14, 'Texas Fit', 'Pão Brioche, Maionese caseira, alface, tomate, cebola roxa, 2 Sassami crocante.', 41.70, null, 'lanches', false),
  (15, 'Combo Individual Completo', 'Lanche + Batata Frita Individual + Refri Lata 350ml + sachês.', 66.70, null, 'combos', false),
  (16, '5 EM 1 SUPER COMBO', '1 Lanche + 3 Tiras de Frango + Batata + Refri + Molho.', 75.70, null, 'combos', false),
  (17, 'Combo Balde Casal', 'Balde pequeno + Refri Lata + Porção (Batata ou Polenta) + 2 Molhos.', 69.70, null, 'combos', false),
  (18, 'Combo Balde Médio (3 Pessoas)', 'Balde Médio + Porção (Batata ou Polenta) + Refri 350ml + 2 Molhos.', 95.70, null, 'combos', false),
  (19, 'Combo Família Real (5 Pessoas)', 'Balde Grande + Polenta Ind. + Batata Ind. + 3 Molhos + Coca 2L.', 149.90, null, 'combos', false),
  (20, 'Polenta Individual', 'Polenta Frita Saborosa e Crocante.', 23.70, null, 'porcoes', false),
  (21, 'Batata Individual', '180g de Batata Frita Crocante e sequinha.', 23.70, null, 'porcoes', false),
  (22, 'Onion Rings Individual', 'Cebola Empanada sequinha e saborosa.', 23.70, null, 'porcoes', false),
  (23, 'Balde de Batata Frita', 'Ideal para 3 pessoas.', 39.90, null, 'porcoes', false),
  (24, 'Balde de Onion Rings', 'Anéis de cebola empanados.', 39.99, null, 'porcoes', false),
  (25, 'Balde de Polenta Frita', 'Sequinha e crocante, serve 3.', 39.99, null, 'porcoes', false),
  (26, 'Molho de Alho', 'Famoso Molho de Alho da The Rooster.', 7.00, null, 'molhos', false),
  (27, 'Molho de Bacon', 'Delicioso molho de Bacon com sabor incomparável.', 7.00, null, 'molhos', false),
  (28, 'Molho Barbecue', 'Lendário Molho de Barbecue.', 7.00, null, 'molhos', false),
  (29, 'Mostarda e Mel', 'Combinação perfeita... Experimente!', 7.00, null, 'molhos', false),
  (30, 'Goiabada com Pimenta', 'A mistura do doce com o toque da pimenta.', 7.00, null, 'molhos', false),
  (31, 'Coca-Cola 350ml', 'Lata super gelada.', 8.00, null, 'bebidas', false),
  (32, 'Guaraná Antarctica 350ml', 'Lata.', 8.00, null, 'bebidas', false),
  (33, 'Fanta Laranja 350ml', 'Lata.', 8.00, null, 'bebidas', false),
  (34, 'Coca Zero 350ml', 'Lata.', 8.00, null, 'bebidas', false),
  (35, 'Sprite Original 350ml', 'Lata.', 8.00, null, 'bebidas', false),
  (36, 'Coca-Cola 2 Litros', 'Garrafa.', 18.50, null, 'bebidas', false),
  (37, 'Guaraná Antarctica 2 Litros', 'Garrafa.', 17.00, null, 'bebidas', false),
  (38, 'Coca Zero 600ml', 'Garrafa.', 14.00, null, 'bebidas', false),
  (39, 'Cerveja Heineken 330ml', 'Long neck. (Para maiores de 18 anos)', 13.00, null, 'bebidas', false),
  (40, 'Sorvete', 'Deliciosa sobremesa refrescante.', 12.00, null, 'sobremesas', false),
  (41, 'Combo Família + Kids', 'Balde Grande + 2 porções + Balde Kids (Batata/Nuggets) + 5 molhos + Refri 2L.', 185.90, null, 'combos', false),
  (42, 'Balde Kids', 'Balde com batata e nuggets, pensado para crianças.', 29.90, null, 'kids', false)
on conflict (id) do nothing;

select setval(pg_get_serial_sequence('public.products', 'id'), (select max(id) from public.products));

insert into public.extras (id, name, price, type) values
  ('bbq', 'Molho BBQ', 3.00, 'sauce'),
  ('alho', 'Molho de Alho', 3.00, 'sauce'),
  ('rose', 'Molho Rosé', 3.00, 'sauce'),
  ('verde', 'Molho Verde', 3.00, 'sauce'),
  ('batata', 'Batata Frita Média', 8.00, 'side'),
  ('bacon', 'Bacon Extra', 4.00, 'addon')
on conflict (id) do nothing;

insert into public.store_settings (id, is_open, delivery_fee, min_order, wait_time) values
  (1, false, 5.00, 20.00, '40-60 min')
on conflict (id) do nothing;

insert into public.coupons (code, rate) values
  ('ROOSTER10', 0.100)
on conflict (code) do nothing;
