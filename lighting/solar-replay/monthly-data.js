// Adapted from Miller et al., Building Data Genome Project 2, Robin_office_Dina.
// Hourly electricity summed by local month and rounded to 0.01 kWh.
// https://github.com/buds-lab/building-data-genome-project-2/blob/master/data/meters/raw/electricity.csv
// CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/
const buildingMonths = [
  ["2016-01", 744, 25731.0],
  ["2016-02", 696, 25828.0],
  ["2016-03", 744, 26135.76],
  ["2016-04", 720, 27465.82],
  ["2016-05", 744, 32406.9],
  ["2016-06", 720, 25180.33],
  ["2016-07", 744, 24158.51],
  ["2016-08", 744, 24083.0],
  ["2016-09", 720, 23636.33],
  ["2016-10", 744, 26303.84],
  ["2016-11", 720, 27045.5],
  ["2016-12", 744, 25835.0],
  ["2017-01", 744, 28218.0],
  ["2017-02", 672, 25748.5],
  ["2017-03", 744, 27664.0],
  ["2017-04", 720, 22359.33],
  ["2017-05", 744, 40420.67],
  ["2017-06", 720, 30043.0],
  ["2017-07", 744, 22588.0],
  ["2017-08", 744, 22828.17],
  ["2017-09", 720, 21518.33],
  ["2017-10", 744, 24606.0],
  ["2017-11", 720, 23911.0],
  ["2017-12", 744, 21267.01]
]
if(typeof module!=='undefined')module.exports=buildingMonths
