//Area de estudo
var roi = geometry

//Coleção de Imagens

var s2 =ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
                      .filterBounds(roi)
                      .filterDate('2025-07-01', '2025-07-30')
                      .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE',1))

var image_cloud= s2.sort('CLOUDY_PIXEL_PERCENTAGE').first()

//Visualizar
print(s2.size())

Map.addLayer(image_cloud, {bands:['B4','B3','B2'],min:0,max:200

2

//Area de estudo
var roi = geometry  
// var roi = ee.Geometry.Point([-35.21547889411283, -5.8120304910746725]);

//Coleção de imagens
var s2 = ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
                        .filterBounds(roi)
                        .filterDate('2022-01-01','2025-08-12')
                        .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE',1))
                       

var image_cloud= s2.sort('CLOUDY_PIXEL_PERCENTAGE').first()

//Visualizar
print(s2.size())

Map.addLayer(image_cloud, {bands:['B4','B3','B2'],min:0,max:2000},'S2 RGB')
Map.addLayer(image_cloud, {bands:['B11','B8','B4'],min:0,max:4000},'S2 SNR')
Map.addLayer(image_cloud, {bands:['B8','B4','B3'],min:0,max:3000},'S2 NRG')

//Calcular os índices
//[] usa para listas  ['B1','B2']
//{} usa para dicionário  {min:0, a:5}
//() definir dados de uma função
var ndvi = image_cloud.normalizedDifference(['B8','B4']).rename('ndvi')
var ndwi = image_cloud.normalizedDifference(['B3','B8']).rename('ndwi')



//criar máscaras
var mask_agua = ndwi.gt(0.1).selfMask()
var mask_veg = ndvi.gt(0.7).selfMask()


//visualizar
Map.addLayer(ndvi, {palette:['red','yellow','green'],min:0,max:1},'ndvi')
Map.addLayer(ndwi, {palette:['white','cyan','blue'],min:0,max:1},'ndwi')
Map.addLayer(mask_agua, {palette:['blue'],min:0,max:1},'agua')
Map.addLayer(mask_veg, {palette:['violet'],min:0,max:1},'vegetação')

3

//Area de estudo
var roi = geometry  
// var roi = ee.Geometry.Point([-35.21547889411283, -5.8120304910746725]);

//Coleção de imagens
var s2 = ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
                        .filterBounds(roi)
                        .filterDate('2022-01-01','2025-08-12')
                        .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE',1))
                       

var image_cloud= s2.sort('CLOUDY_PIXEL_PERCENTAGE').first()

//Visualizar
print(s2.size())

Map.addLayer(image_cloud, {bands:['B4','B3','B2'],min:0,max:2000},'S2 RGB')
Map.addLayer(image_cloud, {bands:['B11','B8','B4'],min:0,max:4000},'S2 SNR')
Map.addLayer(image_cloud, {bands:['B8','B4','B3'],min:0,max:3000},'S2 NRG')

//Calcular os índices
//[] usa para listas  ['B1','B2']
//{} usa para dicionário  {min:0, a:5}
//() definir dados de uma função
var ndvi = image_cloud.normalizedDifference(['B8','B4']).rename('ndvi')
var ndwi = image_cloud.normalizedDifference(['B3','B8']).rename('ndwi')


//criar máscaras
var mask_agua = ndwi.gt(0.1).selfMask()



//visualizar
Map.addLayer(ndvi, {palette:['red','yellow','green'],min:0,max:1},'ndvi')
Map.addLayer(ndwi, {palette:['white','cyan','blue'],min:0,max:1},'ndwi')
Map.addLayer(mask_agua, {palette:['blue'],min:0,max:1},'agua')

4

//roi featurecollection
var roi = ee.FeatureCollection('projects/ee-scriptsambgeo/assets/BR_Municipios_2023')
                                .filter(ee.Filter.inList('NM_MUN',['Queimados']))
                               

//criar funções

//mascara de nuvens
// Máscara de Nuvem Sentinel-2 SR
function maskCloudAndShadowsSR(image) {
  var cloudProb = image.select('MSK_CLDPRB');
  var snowProb = image.select('MSK_SNWPRB');
  var cloud = cloudProb.lt(5);
  var snow = snowProb.lt(5);
  var scl = image.select('SCL');
  var shadow = scl.eq(3);   // 3 = cloud shadow
  var cirrus = scl.eq(10);  // 10 = cirrus

  // Probabilidade de nuvem menor que 5% ou classificação de sombra de nuvem
  var mask = (cloud.and(snow)).and(cirrus.neq(1)).and(shadow.neq(1));
  return image.updateMask(mask)
              .select('B.*')
              .multiply(0.0001)
              .clip(roi)//recortar pela área de estudo
              .copyProperties(image, image.propertyNames())
              .set('date', image.date().format('YYYY-MM-dd'));
}

//função de indices
// Calcula índices
function indices(image) {
  var ndvi = image.normalizedDifference(['B8', 'B4']).rename('ndvi');
  var ndwi = image.normalizedDifference(['B3', 'B8']).rename('ndwi');
  var mndwi = image.normalizedDifference(['B3', 'B11']).rename('mndwi');
  var ndmi = image.normalizedDifference(['B8', 'B11']).rename('ndmi');
  var evi = image.expression(
    '2.5 * ((N - R) / (N + 6 * R - 7.5 * B + 1))',
    {
      'N': image.select('B8'),
      'R': image.select('B4'),
      'B': image.select('B2')
    }
  ).rename('evi');
  var savi = image.expression(
    '(1 + L) * (nir - red) / (nir + red + L)',
    {
      'nir': image.select('B8'),
      'red': image.select('B4'),
      'L': 1.25
    }
  ).rename('savi');
  var nbr = image.normalizedDifference(['B8','B11']).rename('nbr');
 
  return image.addBands([nbr, ndvi, ndwi, mndwi, evi, savi,ndmi]);
}



//Coleção e aplicar funções
var s2 = ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
                          .filterBounds(roi)
                          .filterDate('2025-01-01','2025-08-30')
                          .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE',20)) //CUIDAR o % de nuvem
                          .map(maskCloudAndShadowsSR)
                          .map(indices)
print(s2)
print(s2.size())
print(s2.aggregate_array('date').distinct())
print(s2.aggregate_array('system:id').distinct())

//Visualizar
Map.centerObject(roi,10)
Map.addLayer(roi, {},'ROI')

//graficos
var chart = ui.Chart.image.series({imageCollection:s2.select(['ndvi','evi','savi']),
                          region:roi, reducer:ee.Reducer.mean(),
                          scale:20, xProperty:'system:time_start'})
                          .setChartType('LineChart')
                          .setOptions({
                            title: 'Série temporal índices',
                            hAxis: {title:'Indices média'},
                            vAxis: {title: 'Datas'},
                           
                            legend: { position: 'right' },
                            curveType: 'function',
                            series: {
                              0: { color: 'green' },  // 2021
                              1: { color: 'darkgreen' },    // 2022
                              2: { color: 'lime' }    // 2023
                            }
                          })

print(chart)

//filtrar cenas
var cena1 = s2.filter(ee.Filter.eq('date','2025-03-13')).median()
Map.addLayer(s2,vis1,'Março RGB')
Map.addLayer(s2,vis2,'Março EVI')
Map.addLayer(s2,vis3,'Março EVI')


var cena2 = s2.filter(ee.Filter.eq('date','2025-05-17')).median()
Map.addLayer(cena2,vis1,'Maio RGB')
Map.addLayer(cena2,vis2,'Maio EVI')
Map.addLayer(cena2,vis3,'Maio EVI')



var chart_regions = ui.Chart.image.seriesByRegion(s2.select('ndvi'), roi,
                                ee.Reducer.mean(), 'ndvi', 20, 'system:time_start', 'NM_MUN')
                          .setChartType('LineChart')
                          .setOptions({
                            title: 'Série temporal índices',
                            hAxis: {title:'Indices média'},
                            vAxis: {title: 'Datas'},
                           
                            legend: { position: 'right' },
                            curveType: 'function',
                            series: {
                              0: { color: 'green' },  // 2021
                              1: { color: 'red' },    // 2022
                              2: { color: 'lime' }    // 2023
                            }
                          })

print(chart_regions)



//Como exportar as imagens
Export.image.toDrive({image:cena1.select('ndvi'), description:'cena_mar_ndvi',
                                                  folder:'MINICURSO2025',
fileNamePrefix:'cena_mar_ndvi', region:roi.geometry(), scale:'20',
crs:'EPSG:4674', maxPixels:1e13,
 fileFormat:'GeoTIFF'})