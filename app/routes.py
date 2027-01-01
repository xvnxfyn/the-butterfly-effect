from flask import Blueprint, render_template, jsonify, request
from app import db
from app.models import Node # Pastikan nama model database kamu sesuai

# Inisialisasi blueprint jika proyekmu menggunakannya
main = Blueprint('main', __name__)

@main.route('/')
def landing():
    return render_template('landing.html')

@main.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

@main.route('/history')
def history():
    return render_template('history.html')

@main.route('/node/<int:node_id>')
def node_detail(node_id):
    return render_template('node_detail.html', node_id=node_id)